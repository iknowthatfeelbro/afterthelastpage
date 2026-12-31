// Native scrypt. Version 1 uses OWASP-equivalent N=32768, r=8, p=3 and a random per-account salt.
// Pepper the KDF output with the site's server secret before storage; never store passwords or derived keys.
import {scryptSync, timingSafeEqual} from 'node:crypto';
const encoder=new TextEncoder();
const OPTIONS={N:32768,r:8,p:3,maxmem:67108864};
const hex=bytes=>Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
const asBytes=s=>new Uint8Array(s.match(/../g).map(x=>parseInt(x,16)));
export const validInput=p=>typeof p==='string'&&p.length>0&&p.length<=256&&encoder.encode(p.normalize('NFC')).length<=512;
export function passwordProblem(p,user=''){
 if(!validInput(p)||Array.from(p.normalize('NFC')).length<8||Array.from(p.normalize('NFC')).length>128)return 'Use a password with 8–128 characters. A few unrelated words work well.';
 const n=p.normalize('NFC').toLowerCase().trim();
 const bad=['password','password1','password123','12345678','123456789','1234567890','abcdefgh','qwertyui','qwerty123','qwerty1234','iloveyou','letmein1','admin123','booktok1','11111111','00000000','1234abcd','passwordpassword','password123456789','123456789012345','qwertyuiopasdfgh','letmeinletmein','iloveyouiloveyou','adminadminadmin','booktokbooktokbooktok'];
 if(!n||bad.includes(n)||/^(.{1,4})\1{3,}$/.test(n)||n===user||n===user.repeat(2)||n===user.repeat(3))return 'Choose a less predictable password.';
 return '';
}
export async function passwordVerifier(env,id,password,salt){
 if(!validInput(password)||!/^([a-f0-9]{32})$/.test(salt))throw Error('Invalid password credential');
 const key=scryptSync(password.normalize('NFC'),asBytes(salt),32,OPTIONS);
 const pepper=await crypto.subtle.importKey('raw',encoder.encode(env.COMMUNITY_SALT),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const material=encoder.encode('atlp-password-v1:'+id+':'+hex(key));
 return hex(await crypto.subtle.sign('HMAC',pepper,material));
}
export async function newPassword(env,id,password){
 const salt=hex(crypto.getRandomValues(new Uint8Array(16)));
 return {salt,verifier:await passwordVerifier(env,id,password,salt)};
}
export function safeEqual(a,b){
 if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;
 return timingSafeEqual(encoder.encode(a),encoder.encode(b));
}
