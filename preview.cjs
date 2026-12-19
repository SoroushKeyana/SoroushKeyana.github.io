// Local portfolio preview for YouTube embeds, which require an HTTP referrer.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const port = 4173;
const host = '127.0.0.1';
const types = {
    html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript',
    svg: 'image/svg+xml', png: 'image/png', gif: 'image/gif', jpg: 'image/jpeg',
    avif: 'image/avif', mp3: 'audio/mpeg', pdf: 'application/pdf'
};

http.createServer((request, response) => {
    const fail = status => { response.writeHead(status); response.end(); };
    if (request.headers.host !== host + ':' + port) return fail(403);
    if (!['GET', 'HEAD'].includes(request.method)) return fail(405);
    let name;
    try {
        name = decodeURIComponent(request.url.split('?')[0]).slice(1) || 'index.html';
    } catch { return fail(400); }
    if (!/^(index\.html|guitar\.js|css\/style\.css|images\/[\w -]+\.(svg|png|gif|jpg|avif)|files\/resume\.pdf|files\/lagrima\/lagrima-[1-4]\.mp3)$/.test(name)) {
        return fail(404);
    }
    const file = path.join(__dirname, name);
    fs.stat(file, (err, stat) => {
        if (err || !stat.isFile()) return fail(404);
        response.setHeader('Content-Type', types[path.extname(name).slice(1)]);
        response.setHeader('Content-Length', stat.size);
        response.setHeader('Cache-Control', 'no-store');
        if (request.method === 'HEAD') return response.end();
        fs.createReadStream(file).on('error', () => response.destroy()).pipe(response);
    });
}).listen(port, host, () => {
    console.log('Portfolio preview at http://' + host + ':' + port + '/#projects');
    console.log('Press Ctrl+C to stop.');
});
