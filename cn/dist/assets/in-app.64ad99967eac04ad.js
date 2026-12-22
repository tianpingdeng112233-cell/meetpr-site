if (new URLSearchParams(location.search).get('from') === 'app') {
  const root = document.documentElement;
  root.classList.add('in-app');
  // 分段加载时也不能点到尚未处理的链接。
  root.inert = true;
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.nav, .foot__top').forEach(el => el.remove());
    const pages = ['/privacy', '/privacy/collection', '/privacy/sdk', '/privacy/en', '/terms', '/support'];
    for (const link of document.querySelectorAll('main a[href]')) {
      const url = new URL(link.href);
      if (url.protocol === 'mailto:') continue;
      const local = url.origin === location.origin || url.origin === 'https://meetpr.cn';
      const path = url.pathname.replace(/\/(?:index\.html)?$/, '');
      if (!local || !pages.includes(path) || url.hash === '#pricing') {
        link.replaceWith(...link.childNodes);
      } else if (!link.getAttribute('href').startsWith('#')) {
        // 目录的 #sN 自动沿用当前查询串，doc-toc.js 也直接读取此片段。
        url.searchParams.set('from', 'app');
        link.href = path + '/' + url.search + url.hash;
      }
    }
    root.inert = false;
  });
}
