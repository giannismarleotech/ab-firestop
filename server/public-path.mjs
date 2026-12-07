export const publicPath = path => '/' + path.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '');
