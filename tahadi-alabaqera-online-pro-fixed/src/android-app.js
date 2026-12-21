// 33.54.0: the Google Play app (a Trusted Web Activity) proves it belongs to this site through
// /.well-known/assetlinks.json. Without a matching fingerprint the app still opens the game, only
// with a browser address bar on top.
export const ANDROID_PACKAGE='com.bosrag.alabaqera';
// SHA-256 of the app signing key (Play Console → App integrity) and of the upload key.
// They can also be set without a new release: the ANDROID_SHA256 variable, comma separated.
export const ANDROID_SHA256=[];
const PRINT=/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;
export function assetLinks(env){
 const extra=String(env?.ANDROID_SHA256||'').split(/[\s,]+/).map(f=>f.trim().toUpperCase()).filter(f=>PRINT.test(f));
 const prints=[...new Set([...ANDROID_SHA256,...extra])];
 return [{relation:['delegate_permission/common.handle_all_urls'],target:{namespace:'android_app',package_name:ANDROID_PACKAGE,sha256_cert_fingerprints:prints}}];
}
export function assetLinksResponse(env){
 return new Response(JSON.stringify(assetLinks(env)),{headers:{'content-type':'application/json; charset=utf-8','cache-control':'public, max-age=300','access-control-allow-origin':'*'}});
}
