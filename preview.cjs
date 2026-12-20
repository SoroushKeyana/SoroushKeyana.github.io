// Local portfolio preview for YouTube embeds, which require an HTTP referrer.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const port = 4173;
const host = '127.0.0.1';
const types = {
    html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript',
    svg: 'image/svg+xml', png: 'image/png', gif: 'image/gif', jpg: 'image/jpeg',
    avif: 'image/avif', webp: 'image/webp', mp3: 'audio/mpeg', pdf: 'application/pdf'
};

http.createServer((request, response) => {
    const fail = status => { response.writeHead(status); response.end(); };
    if (request.headers.host !== host + ':' + port) return fail(403);
    if (!['GET', 'HEAD'].includes(request.method)) return fail(405);
    let name;
    try {
        name = decodeURIComponent(request.url.split('?')[0]).slice(1) || 'index.html';
    } catch { return fail(400); }
    const audio = /^files\/(dutar\/dutar|lagrima\/lagrima-[1-4]|(harry-potter|lord-of-the-rings|science|stockholm)\/track)\.mp3$/;
    if (!audio.test(name) && !/^(index\.html|instruments\.js|portfolio\.js|css\/style\.css|images\/[\w -]+\.(svg|png|gif|jpg|avif|webp)|files\/resume\.pdf)$/.test(name)) {
        return fail(404);
    }
    const file = path.join(__dirname, name);
    fs.stat(file, (err, stat) => {
        if (err || !stat.isFile()) return fail(404);
        response.setHeader('Content-Type', types[path.extname(name).slice(1)]);
        response.setHeader('Cache-Control', 'no-store');
        // Audio players request byte ranges to seek within a track.
        response.setHeader('Accept-Ranges', 'bytes');
        const range = request.method === 'GET' && request.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
        const start = range ? Number(range[1]) : 0;
        const end = range && range[2] ? Math.min(Number(range[2]), stat.size - 1) : stat.size - 1;
        if (range) {
            if (start > end) {
                response.setHeader('Content-Range', `bytes */${stat.size}`);
                return fail(416);
            }
            response.statusCode = 206;
            response.setHeader('Content-Range', `bytes ${start}-${end}/${stat.size}`);
        }
        response.setHeader('Content-Length', end - start + 1);
        if (request.method === 'HEAD') return response.end();
        fs.createReadStream(file, range ? { start, end } : undefined)
            .on('error', () => response.destroy()).pipe(response);
    });
}).listen(port, host, () => {
    console.log('Portfolio preview at http://' + host + ':' + port + '/#projects');
    console.log('Press Ctrl+C to stop.');
});
