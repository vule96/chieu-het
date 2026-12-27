// Hiện đúng biển tên theo ngôn ngữ ngay từ màn chờ
{
  let l;
  try { l = JSON.parse(localStorage.getItem('covua3d.v1') || '{}').set?.lang; } catch { }
  l = l || (/^vi/i.test(navigator.language || '') ? 'vi' : 'en');
  document.documentElement.lang = l;
  document.querySelector('#load img').src = 'assets/ui/logo-' + l + '.webp';
}
