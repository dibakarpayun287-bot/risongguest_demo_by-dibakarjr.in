<?php
require __DIR__.'/config.php';
ini_set('display_errors','0');
date_default_timezone_set('Asia/Kolkata');
ini_set('session.use_strict_mode','1');
session_set_cookie_params(['httponly'=>true,'samesite'=>'Strict','secure'=>!empty($_SERVER['HTTPS'])]);
session_start();
if(!empty($_SESSION['ok'])){if(time()-($_SESSION['seen']??0)>1800)$_SESSION=[];else $_SESSION['seen']=time();} // 30 minutes idle = logged out
header('X-Frame-Options: DENY'); header('Referrer-Policy: same-origin');
header('Content-Type: application/json'); header('Cache-Control: no-store'); header('X-Content-Type-Options: nosniff');
function out($d,$c=200){http_response_code($c);echo json_encode($d);exit;}
function fail($m,$c=400){out(['error'=>$m],$c);}
const DB=__DIR__.'/store/db.php';
$lock=fopen(__DIR__.'/store/lock','c'); if(!$lock) fail('The store folder is not writable.',500); flock($lock,LOCK_EX);
$def=json_decode(file_get_contents(__DIR__.'/defaults.json'),true);
$db=is_file(DB)?json_decode(substr(file_get_contents(DB),14),true):null;
if(is_file(DB)&&!is_array($db)) fail('Saved data is damaged. Restore store/db.php from a backup.',500);
if(!$db) $db=['user'=>null,'rooms'=>$def['rooms'],'hero'=>$def['hero'],'places'=>$def['places'],'dishes'=>$def['dishes'],'settings'=>$def['settings'],'bookings'=>[],'hits'=>[]];
$db['dishes']=$db['dishes']??$def['dishes'];
function save(){global $db;$t=DB.'.tmp';if(file_put_contents($t,"<?php exit; ?>".json_encode($db))===false||!rename($t,DB))fail('Could not save.',500);}
function pub(){global $db,$def;return ['rooms'=>$db['rooms'],'hero'=>$db['hero'],'places'=>$db['places'],'dishes'=>(object)$db['dishes'],'settings'=>$db['settings'],'menu'=>menu()];}
function menu(){global $db,$def;$m=$def['menu'];$p=$db['prices']??[];
  foreach($m['thalis'] as &$x)$x[1]=$p['tribal|'.$x[0]]??$x[1];
  foreach(['tribal','modern'] as $k)foreach($m[$k] as &$c)foreach($c['items'] as &$y)$y[1]=$p[$k.'|'.$y[0]]??$y[1];
  return $m;}
function limit($k,$max,$sec){global $db;$k.=':'.($_SERVER['REMOTE_ADDR']??'');$h=array_values(array_filter($db['hits'][$k]??[],fn($t)=>$t>time()-$sec));if(count($h)>=$max)fail('Too many attempts. Please try again later or call us.',429);$h[]=time();$db['hits'][$k]=$h;save();}
function s($k,$n=200){$v=$_POST[$k]??'';return is_string($v)?mb_substr(trim($v),0,$n):'';}
function &room($id){global $db;foreach($db['rooms'] as &$r)if($r['id']===$id)return $r;fail('Room not found.');}
function overlap($rid,$in,$out,$skip=''){global $db;foreach($db['bookings'] as $b)if($b['room']===$rid&&$b['status']==='confirmed'&&$b['id']!==$skip&&$in<$b['out']&&$out>$b['in'])return true;return false;}
function norm($x){return mb_strtolower(preg_replace('/\s+/',' ',trim($x)));}
function isdate($d){$x=DateTime::createFromFormat('!Y-m-d',$d);return $x&&$x->format('Y-m-d')===$d;}
$a=$_GET['a']??'';
if($a==='data') out(pub());
if($a==='busy'){$in=$_GET['in']??'';$o=$_GET['out']??'';$ids=[];foreach($db['rooms'] as $r)if(overlap($r['id'],$in,$o))$ids[]=$r['id'];out(['busy'=>$ids]);}
if($a==='me') out(['setup'=>!$db['user'],'login'=>!empty($_SESSION['ok'])]);
if($_SERVER['REQUEST_METHOD']!=='POST') fail('POST only.',405);
if(($_SERVER['HTTP_X_APP']??'')!=='1') fail('Bad request.',403);
if($a==='book'){
  $r=room(s('room'));$in=s('in');$o=s('out');$name=s('name',80);$phone=s('phone',20);$g=max(1,min(20,(int)s('guests')));
  if(!$name||!preg_match('/^\+?[0-9 ]{10,15}$/',$phone))fail('Enter your name and a valid phone number.');
  if(!isdate($in)||!isdate($o)||$in<date('Y-m-d')||$o<=$in)fail('Please choose valid dates.');
  $n=(int)round((strtotime($o)-strtotime($in))/86400); if($n>60)fail('For long stays please call us.');
  if(!$r['open']||overlap($r['id'],$in,$o))fail('Sorry, this room is not available for those dates.');
  if($r['persons']&&$g>$r['persons'])fail('This room takes up to '.$r['persons'].' persons.');
  limit('book',5,3600);
  $b=['id'=>strtoupper(bin2hex(random_bytes(3))),'room'=>$r['id'],'roomName'=>$r['name'],'name'=>$name,'phone'=>$phone,'guests'=>$g,'in'=>$in,'out'=>$o,'total'=>$n*($r['offer']?:$r['price']),'status'=>'new','at'=>date('Y-m-d H:i')];
  $db['bookings'][]=$b;save();out(['ok'=>true,'id'=>$b['id'],'total'=>$b['total']]);
}
if($a==='setup'){
  if($db['user'])fail('Login already created.');limit('login',8,900);
  if(!hash_equals(SETUP_CODE,s('code')))fail('Wrong setup code (see config.php).');
  if(strlen(s('username'))<3||strlen($_POST['password']??'')<8)fail('Username 3+ and password 8+ characters.');
  if(mb_strlen(s('question',150))<8||mb_strlen(norm(s('answer',100)))<3)fail('Add a personal question (8+ characters) and its answer (3+).');
  $db['user']=['name'=>s('username',40),'hash'=>password_hash($_POST['password'],PASSWORD_DEFAULT),'q'=>s('question',150),'ans'=>password_hash(norm(s('answer',100)),PASSWORD_DEFAULT)];save();session_regenerate_id(true);$_SESSION['ok']=1;$_SESSION['seen']=time();out(['ok'=>true]);
}
if($a==='login'){
  limit('login',8,900);
  if(!$db['user']||s('username',40)!==$db['user']['name']||!password_verify($_POST['password']??'',$db['user']['hash']))fail('Wrong username or password.',401);
  if(s('answer',100)==='')out(['question'=>$db['user']['q']]); // step 2: asked only after the password is right
  if(!password_verify(norm(s('answer',100)),$db['user']['ans']))fail('Wrong answer.',401);
  session_regenerate_id(true);$_SESSION['ok']=1;$_SESSION['seen']=time();out(['ok'=>true]);
}
if(empty($_SESSION['ok'])) fail('Please log in.',401);
if($a==='logout'){$_SESSION=[];session_destroy();out(['ok'=>true]);}
if($a==='state') out(pub()+['bookings'=>$db['bookings']]);
if($a==='room'){
  $r=&room(s('id'));
  $r['name']=s('name',40)?:$r['name'];$r['about']=s('about',600);$r['offerText']=s('offerText',80);
  $r['price']=max(1,(int)s('price'));$r['discount']=max(0,min(90,(int)s('discount')));$r['persons']=max(0,min(20,(int)s('persons')));$r['open']=s('open')==='1';
  $r['offer']=$r['discount']?max(1,(int)round($r['price']*(100-$r['discount'])/100)):0;
  save();out(['ok'=>true]);
}
function dishNames(){global $def;$n=array_column($def['menu']['thalis'],0);foreach(['tribal','modern'] as $k)foreach($def['menu'][$k] as $c)$n=array_merge($n,array_column($c['items'],0));return $n;}
function &gallery($t){global $db;if($t==='hero')return $db['hero'];[$k,$id]=array_pad(explode(':',$t,2),2,'');
  if($k==='room'){$r=&room($id);return $r['images'];}
  if($k==='place')foreach($db['places'] as &$p)if($p['id']===$id)return $p['images'];
  fail('Unknown gallery.');}
if($a==='upload'){
  $f=$_FILES['photo']??null;if(!$f||$f['error']!==0||$f['size']>8e6)fail('Upload failed. Photo must be under 8 MB.');
  $i=@getimagesize($f['tmp_name']);$ext=[IMAGETYPE_JPEG=>'jpg',IMAGETYPE_PNG=>'png',IMAGETYPE_WEBP=>'webp'][$i[2]??0]??null;if(!$ext)fail('Only JPG, PNG or WEBP photos.');
  $t=s('target');$dish=str_starts_with($t,'dish:')?substr($t,5):null;
  if($dish!==null){if(!in_array($dish,dishNames(),true))fail('Unknown dish.');$none=[];$g=&$none;}else $g=&gallery($t);
  $n='uploads/'.bin2hex(random_bytes(8)).'.'.$ext;
  if(!move_uploaded_file($f['tmp_name'],__DIR__.'/'.$n))fail('The uploads folder is not writable.',500);
  $old=s('replace');$at=$old===''?false:array_search($old,$g,true);
  if($at!==false){$g[$at]=$n;if(preg_match('#^uploads/[a-f0-9]+\.(jpg|png|webp)$#',$old))@unlink(__DIR__.'/'.$old);}else $g[]=$n;
  if($dish!==null)$db['dishes'][$dish]=$n;save();out(['ok'=>true]);
}
if($a==='dishprice'){$k=s('kitchen');$n=s('name');$v=s('price',7);
  if(!in_array($k,['tribal','modern'],true)||!in_array($n,dishNames(),true))fail('Unknown dish.');
  if($v!==''&&!preg_match('/^[0-9]{1,6}$/',$v))fail('Price must be a number.');
  $db['prices'][$k.'|'.$n]=$v===''?'Ask':(string)(int)$v;save();out(['ok'=>true]);}
if($a==='imgorder'){$g=&gallery(s('target'));$i=array_search(s('path'),$g,true);
  if($i!==false&&$i>0){[$g[$i-1],$g[$i]]=[$g[$i],$g[$i-1]];save();}out(['ok'=>true]);}
if($a==='deldish'){unset($db['dishes'][s('name')]);save();out(['ok'=>true]);}
if($a==='delimg'){$g=&gallery(s('target'));$p=s('path');$g=array_values(array_filter($g,fn($x)=>$x!==$p));
  if(preg_match('#^uploads/[a-f0-9]+\.(jpg|png|webp)$#',$p))@unlink(__DIR__.'/'.$p);save();out(['ok'=>true]);}
if($a==='booking'){
  foreach($db['bookings'] as $k=>&$b)if($b['id']===s('id')){
    $st=s('status');
    if($st==='delete')array_splice($db['bookings'],$k,1);
    elseif(in_array($st,['confirmed','cancelled'])){if($st==='confirmed'&&overlap($b['room'],$b['in'],$b['out'],$b['id']))fail('This room already has a confirmed booking on those dates.');$b['status']=$st;}
    save();out(['ok'=>true]);}
  fail('Booking not found.');
}
if($a==='settings'){foreach(['phone','whatsapp','map','ownerPhone','kitchenPhone','email','pin','near','reg'] as $k)$db['settings'][$k]=s($k);
  foreach(['instagram','youtube','facebook'] as $k){$v=s($k);if($v&&!preg_match('#^https://#',$v))fail('Links must start with https://');$db['settings'][$k]=$v;}
  save();out(['ok'=>true]);}
if($a==='password'){if(!password_verify($_POST['old']??'',$db['user']['hash']))fail('Old password is wrong.');if(strlen($_POST['password']??'')<8)fail('New password needs 8+ characters.');$db['user']['hash']=password_hash($_POST['password'],PASSWORD_DEFAULT);save();out(['ok'=>true]);}
fail('Unknown action.',404);
