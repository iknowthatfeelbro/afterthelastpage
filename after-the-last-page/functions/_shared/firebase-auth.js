// All Firebase calls are server-side. Never expose provider tokens or log credentials.
export const managedEnabled=env=>typeof env.FIREBASE_API_KEY==='string'&&env.FIREBASE_API_KEY.length>=20&&env.READER_MANAGED_AUTH==='enabled';
export const emailAddress=value=>typeof value==='string'&&value.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())?value.trim().toLowerCase():null;
export const passwordValid=(value,signup=false)=>typeof value==='string'&&value.length>=(signup?15:1)&&value.length<=256;
export class ProviderError extends Error{
 constructor(code){super('Authentication provider request failed.');this.code=code;}
}
async function call(env,operation,body){
 const url='https://identitytoolkit.googleapis.com/v1/accounts:'+operation+'?key='+encodeURIComponent(env.FIREBASE_API_KEY);
 let result,parsed;
 try{result=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(10000),redirect:'error'});parsed=await result.json();}
 catch{throw new ProviderError('UNAVAILABLE');}
 if(!result.ok)throw new ProviderError(String(parsed?.error?.message||'UNAVAILABLE').split(' : ')[0]);
 return parsed;
}
export async function register(env,email,password,username){
 const user=await call(env,'signUp',{email,password,returnSecureToken:true});
 if(!user.idToken)throw new ProviderError('UNAVAILABLE');
 // The display name is only a suggestion for our private username; never an identity key.
 try{await call(env,'update',{idToken:user.idToken,displayName:username,returnSecureToken:false});}catch{}
 await call(env,'sendOobCode',{requestType:'VERIFY_EMAIL',idToken:user.idToken});
}
export async function identify(env,email,password){
 const user=await call(env,'signInWithPassword',{email,password,returnSecureToken:true});
 if(!user.idToken||typeof user.localId!=='string')throw new ProviderError('UNAVAILABLE');
 const lookup=await call(env,'lookup',{idToken:user.idToken});
 const profile=lookup.users?.[0];
 if(!profile||profile.localId!==user.localId||profile.disabled===true)throw new ProviderError('INVALID_LOGIN_CREDENTIALS');
 return {subject:user.localId,verified:profile.emailVerified===true,username:profile.displayName||'',token:user.idToken};
}
export async function resend(env,email,password){
 const user=await identify(env,email,password);
 if(!user.verified)await call(env,'sendOobCode',{requestType:'VERIFY_EMAIL',idToken:user.token});
}
export async function resetPassword(env,email){
 await call(env,'sendOobCode',{requestType:'PASSWORD_RESET',email});
}
export async function removeIdentity(env,identity){
 await call(env,'delete',{idToken:identity.token});
}
