'use strict';
// Optional comment service. No npm packages or browser admin credentials.
// Run "node portfolio-server.cjs review" in a second terminal to moderate submissions.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { randomUUID } = require('node:crypto');
const { createInterface } = require('node:readline/promises');

const home = path.resolve(process.env.PORTFOLIO_DATA_DIR ||
  path.join(os.homedir(), '.krishnaswamy-portfolio', 'comments'));
const validId = /^[a-f0-9-]{36}$/;
for (const queue of ['pending','approved']) {
  fs.mkdirSync(path.join(home, queue), {recursive:true,mode:0o700});
}
function filename(queue,id) {
  if (!validId.test(id)) throw Error('Invalid comment ID.');
  return path.join(home,queue,id + '.json');
}
function comments(queue) {
  const list = [];
  for (const file of fs.readdirSync(path.join(home,queue))) {
    const id = file.slice(0,-5);
    if (!file.endsWith('.json') || !validId.test(id)) continue;
    try {
      const row = JSON.parse(fs.readFileSync(filename(queue,id),'utf8'));
      if (typeof row.comment === 'string' && typeof row.date === 'string') {
        list.push({id,comment:row.comment,date:row.date});
      }
    } catch (err) {
      if (err.code !== 'ENOENT') console.error('Unable to read comment',id);
    }
  }
  return list.sort((a,b) => b.date.localeCompare(a.date));
}
function queueComment(comment) {
  const id = randomUUID();
  const dest = filename('pending',id);
  const data = JSON.stringify({date:new Date().toISOString(),comment});
  fs.writeFileSync(dest+'.tmp', data, {mode:0o600,flag:'wx'});
  fs.renameSync(dest+'.tmp',dest);
}
function moderate(id,action) {
  const file = filename('pending',id);
  if (action === 'approve') fs.renameSync(file,filename('approved',id));
  else if (action === 'reject') fs.unlinkSync(file);
  else throw Error('Choose approve or reject.');
  console.log(action === 'approve' ? 'Published.' : 'Rejected and removed.');
}
function printEntry(item) {
  // Never interpret formatting or terminal control sequences from visitor text.
  const plain = item.comment.replace(/[\x00-\x1F\x7F-\x9F\u202a-\u202e\u2066-\u2069]/g,' ');
  console.log('\n%s   %s\n%s',item.id,item.date,JSON.stringify(plain));
}
async function review() {
  const waiting = comments('pending');
  if (!waiting.length) return console.log('No pending comments.');
  const terminal = createInterface({input:process.stdin,output:process.stdout});
  try {
    for (const item of waiting.reverse()) {
      printEntry(item);
      const reply = (await terminal.question('Approve [a], reject [r], skip [Enter] or quit [q]? ')).toLowerCase().trim();
      if (reply === 'q') break;
      if (reply === 'a' || reply === 'r') moderate(item.id, reply === 'a' ? 'approve' : 'reject');
    }
  } finally { terminal.close(); }
}
const attempts = new Map();
function allowed(ip) {
  const now = Date.now();
  const recent = (attempts.get(ip)||[]).filter(time => now-time < 60000);
  if (recent.length >= 10) return false;
  recent.push(now);
  attempts.set(ip,recent);
  return true;
}
function json(res,status,body) {
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  res.end(JSON.stringify(body));
}
async function feedback(req,res) {
  if (req.method === 'GET') {
    const publicItems = comments('approved').map(({comment,date}) => ({comment,date}));
    return json(res,200,publicItems);
  }
  if (req.method !== 'POST') return json(res,405,{error:'Unsupported method'});
  if (req.headers['sec-fetch-site']==='cross-site') return json(res,403,{error:'Use the portfolio form'});
  if (req.headers['content-type']?.split(';')[0].toLowerCase()!=='application/json') {
    return json(res,415,{error:'JSON required'});
  }
  if (!allowed(req.socket.remoteAddress)) return json(res,429,{error:'Please wait a minute'});
  let size = 0;
  const pieces = [];
  for await (const part of req) {
    size += part.length;
    if (size > 8192) return json(res,413,{error:'Message too long'});
    pieces.push(part);
  }
  let body;
  try { body = JSON.parse(Buffer.concat(pieces).toString('utf8')); }
  catch { return json(res,400,{error:'Invalid data'}); }
  const comment = typeof body?.comment === 'string' ? body.comment.trim() : '';
  if (!comment || comment.length>1000) return json(res,400,{error:'Write 1 to 1000 characters'});
  queueComment(comment);
  return json(res,201,{status:'pending'});
}
function start() {
  const host = process.env.HOST || '127.0.0.1';
  const port = Number(process.env.PORT || 5500);
  const shell = fs.readFileSync(path.join(__dirname,'index.html'),'utf8')
    .replace('<!-- COMMENT_SERVICE -->','<meta name="portfolio-comments" content="./api/comments">');
  const assets = new Map();
  const types = {'.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.pdf':'application/pdf'};
  // Only serve the artwork, branding and résumé. The moderation queue is outside this tree.
  function collect(folder) {
    for (const entry of fs.readdirSync(path.join(__dirname,folder),{withFileTypes:true})) {
      const relative = folder + '/' + entry.name;
      if (entry.isDirectory()) collect(relative);
      else if (entry.isFile() && types[path.extname(entry.name).toLowerCase()]) {
        assets.set('/'+relative,path.join(__dirname,relative));
      }
    }
  }
  collect('images');
  assets.set('/Krishna Resume.pdf',path.join(__dirname,'Krishna Resume.pdf'));
  setInterval(() => {
    for (const [ip,times] of attempts) if (Date.now()-times[times.length-1]>60000) attempts.delete(ip);
  },60000).unref();
  const server = http.createServer(async (req,res) => {
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    try {
      let url;
      try { url = decodeURIComponent(req.url.split('?')[0]); }
      catch { return json(res,400,{error:'Invalid path'}); }
      if (url==='/api/comments') return await feedback(req,res);
      if (!['GET','HEAD'].includes(req.method)) return json(res,405,{error:'Unsupported method'});
      if (url==='/' || url==='/index.html') {
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'});
        return res.end(shell);
      }
      const file = assets.get(url);
      if (!file) return json(res,404,{error:'Not found'});
      const stat = await fs.promises.stat(file);
      res.writeHead(200,{'Content-Type':types[path.extname(file).toLowerCase()],
        'Content-Length':stat.size,'Cache-Control':'public, max-age=3600'});
      if (req.method==='HEAD') return res.end();
      fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res);
    } catch (err) {
      console.error('Request failed:',err.code || 'unknown');
      if (!res.headersSent) json(res,500,{error:'Please try again'});
      else res.destroy();
    }
  });
  server.on('error',e=>{
    if (e.code==='EADDRINUSE' && !process.env.PORT) {
      server.listen(0,host);
      return;
    }
    console.error(e.message);
    process.exitCode=1;
  });
  server.on('listening',()=>{
    console.log('Portfolio with comments on http://%s:%d/',host,server.address().port);
    console.log('Leave this window open. Use Review-Comments.cmd or node portfolio-server.cjs review in a second terminal.');
  });
  server.listen(port,host);
}
async function main() {
  const [action,id] = process.argv.slice(2);
  if (!action) return start();
  if (action==='review') return review();
  if (action==='pending' || action==='approved') return comments(action).forEach(printEntry);
  if (action==='approve' || action==='reject') return moderate(id,action);
  if (action==='remove') return fs.unlinkSync(filename('approved',id));
  console.log('Commands: review, pending, approved, approve ID, reject ID, remove ID.');
}
main().catch(err=>{console.error(err.message);process.exitCode=1;});
