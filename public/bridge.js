const offline=location.protocol==='file:'
const dossier='belgeler/balcali/'+(offline?'index.html':'')
function oldArchive(){
 const q=new URLSearchParams(location.search)
 if(['vaka','belge','bag','t'].some(k=>q.has(k))||/^#(home|hikaye|vakalar|arsiv|belgesel|harita|ag|yontem|main)$/.test(location.hash)){
 location.replace(dossier+location.search+location.hash);return true
 }
 return false
}
oldArchive()
