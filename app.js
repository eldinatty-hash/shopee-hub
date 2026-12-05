/* Shopee Hub — frontend Supabase. Semua akses data dibatasi RLS di database. */
(() => {
  const cfg = window.SHOPEE_HUB_CONFIG || {};
  const configured = cfg.SUPABASE_URL && !cfg.SUPABASE_URL.includes("GANTI-") && cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.includes("GANTI-");
  const db = configured ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;
  const $ = id => document.getElementById(id);
  let admin = null, products = [], customers = [], orders = [], attendance = [], page = 'home';
  const starter = ['Baju Kemeja','Baju Kaos Polos','Celana Jeans','Jam Tangan','Headset','Sepatu','Kaos Kaki','Tas','Kacamata','Helm','Parfum'];
  const rupiah = n => new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(n || 0);
  const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const toast = msg => { $('toast').textContent=msg; $('toast').classList.add('show'); setTimeout(()=>$('toast').classList.remove('show'),2600); };
  const dateNow = () => new Date().toISOString().slice(0,10);
  const showLogin = () => { $('loginView').classList.remove('hidden'); $('appView').classList.add('hidden'); };
  const showApp = () => { $('loginView').classList.add('hidden'); $('appView').classList.remove('hidden'); };
  async function loadProfile(){
    const {data,error}=await db.from('admin_profiles').select('*').eq('id',admin.id).single();
    if(error) throw error; return data;
  }
  async function refresh(){
    const results=await Promise.all([
      db.from('products').select('*').order('created_at',{ascending:false}),
      db.from('customers').select('*').order('created_at',{ascending:false}),
      db.from('orders').select('*, customers(name), products(name,price)').order('created_at',{ascending:false}),
      db.from('attendance').select('*').order('work_date',{ascending:false})
    ]);
    for(const r of results) if(r.error) throw r.error;
    [products,customers,orders,attendance]=results.map(r=>r.data||[]);
  }
  async function enterApp(){
    admin=await loadProfile(); await refresh(); showApp(); render();
  }
  $('loginForm').addEventListener('submit',async e=>{
    e.preventDefault(); if(!db){$('loginMessage').textContent='Konfigurasi Supabase belum diisi. Buka config.js terlebih dahulu.';return;}
    $('loginMessage').textContent='Memeriksa akun...';
    const {data,error}=await db.auth.signInWithPassword({email:$('loginEmail').value.trim(),password:$('loginPassword').value});
    if(error){$('loginMessage').textContent=error.message;return;}
    admin=data.user;
    try{await enterApp();}catch(err){await db.auth.signOut();admin=null;$('loginMessage').textContent='Gagal memuat data admin. Periksa tabel, profil admin, dan kebijakan RLS: '+err.message;}
  });
  $('logoutBtn').addEventListener('click',async()=>{await db.auth.signOut();admin=null;showLogin();$('loginPassword').value='';});
  $('menuToggle').addEventListener('click',()=>$('sidebar').classList.toggle('open'));
  $('navigation').addEventListener('click',e=>{const b=e.target.closest('[data-page]');if(!b)return;page=b.dataset.page;$('sidebar').classList.remove('open');render();});
  document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>$(b.dataset.close).close()));
  function pageHead(title,desc,action=''){return `<div class="page-head"><div><h1>${title}</h1><p>${desc}</p></div>${action}</div>`;}
  function render(){
    document.querySelectorAll('.nav-link[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===page));
    const titles={home:'Beranda',calendar:'Kalender',attendance:'Jadwal Kerja',products:'Upload Barang',stock:'Laporan Barang',customers:'Data Pelanggan',orders:'Daftar Pesanan',buyers:'Jumlah Pembeli'};
    $('pageTitle').textContent=titles[page]||'Beranda';
    const views={home:homePage,calendar:calendarPage,attendance:attendancePage,products:productsPage,stock:stockPage,customers:customersPage,orders:ordersPage,buyers:buyersPage};
    $('content').innerHTML=(views[page]||homePage)();
    bindPage();
  }
  function homePage(){
    const today=attendance.find(a=>a.work_date===dateNow());
    return pageHead('Beranda','Ringkasan dan informasi admin Shopee Hub')+
    `<div class="grid stats">
      <div class="stat"><span class="stat-icon">▣</span><small>Total jenis produk</small><strong>${products.length}</strong><small>Produk terdaftar</small></div>
      <div class="stat"><span class="stat-icon">♙</span><small>Total pelanggan</small><strong>${customers.length}</strong><small>Data pelanggan</small></div>
      <div class="stat"><span class="stat-icon">🛒</span><small>Total pesanan</small><strong>${orders.length}</strong><small>Semua status</small></div>
      <div class="stat"><span class="stat-icon">◷</span><small>Absensi hari ini</small><strong>${today?.check_in?'Masuk':'Belum'}</strong><small>${today?.check_out?'Sudah pulang':'Aktivitas kerja'}</small></div>
    </div>
    <div class="grid profile-layout">

<section class="profile-card profile-main">
  <img
    class="profile-photo"
    id="adminPhoto"
    src="${admin.avatar_url ? esc(admin.avatar_url) : 'https://placehold.co/200x200/fde8e2/ee4d2d?text=Admin'}"
    alt="Foto admin"
  >

  <h2>${esc(admin.full_name)}</h2>
  <p class="muted">Administrator Shopee Hub</p>

  <span class="status">● ${esc(admin.status || 'Aktif')}</span>

  <div class="photo-upload">
    <label for="adminPhotoInput" class="photo-upload-btn">
      📷 Ganti Foto Admin
    </label>
    <input
      type="file"
      id="adminPhotoInput"
      accept="image/jpeg,image/png,image/webp"
      hidden
    >
    <small class="muted">JPG, PNG, atau WEBP. Maksimal 3 MB.</small>
  </div>
</section>

      <section class="panel"><h2>Informasi Admin</h2><div class="profile-details">
        ${detail('NIM',admin.nim)}${detail('Nama Admin',admin.full_name)}${detail('Umur',admin.age?admin.age+' tahun':'-')}${detail('Agama',admin.religion||'-')}${detail('Status Admin',admin.status||'Aktif')}${detail('Alamat Admin',admin.address||'-')}
      </div></section>
    </div>`;
  }
  function detail(k,v){return `<div class="detail"><small>${k}</small><b>${esc(v||'-')}</b></div>`;}
  function calendarPage(){
    const now=new Date(),year=now.getFullYear(),month=now.getMonth(),first=new Date(year,month,1).getDay(),days=new Date(year,month+1,0).getDate();
    const cells=['Min','Sen','Sel','Rab','Kam','Jum','Sab'].map(d=>`<div class="day-name">${d}</div>`).join('');
    let body='';for(let i=0;i<first;i++)body+='<div></div>';
    for(let d=1;d<=days;d++){const key=`${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;const a=attendance.find(x=>x.work_date===key);body+=`<div class="day ${d===now.getDate()?'today':''} ${a?'has-event':''}" title="${a?'Absensi tercatat':''}">${d}${a?'<br><small>●</small>':''}</div>`;}
    return pageHead('Kalender','Tanggal dengan tanda titik memiliki catatan absensi')+`<section class="panel"><div class="calendar-head"><h2>${now.toLocaleDateString('id-ID',{month:'long',year:'numeric'})}</h2><span class="muted">${attendance.length} catatan absensi</span></div><div class="calendar-grid">${cells}${body}</div></section>`;
  }
  function attendancePage(){
    const today=attendance.find(a=>a.work_date===dateNow());
    return pageHead('Jadwal Kerja','Catat jam masuk dan jam pulang admin')+
    `<section class="panel"><h2>Absensi Hari Ini</h2><p class="muted">${new Date().toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</p>
    <div class="grid form-grid"><div class="detail"><small>Jam masuk</small><b>${today?.check_in||'Belum absen'}</b></div><div class="detail"><small>Jam pulang</small><b>${today?.check_out||'Belum absen'}</b></div></div>
    <div class="toolbar" style="margin-top:16px"><button class="primary" id="checkInBtn" ${today?.check_in?'disabled':''}>Absen Masuk</button><button class="primary" id="checkOutBtn" ${!today?.check_in||today?.check_out?'disabled':''}>Absen Pulang</button></div></section>
    <h2>Riwayat Jadwal Kerja</h2>${attendanceTable()}`;
  }
  function attendanceTable(){return `<div class="table-wrap"><table><thead><tr><th>Tanggal</th><th>Masuk</th><th>Pulang</th><th>Catatan</th></tr></thead><tbody>${attendance.map(a=>`<tr><td>${esc(a.work_date)}</td><td>${esc(a.check_in||'-')}</td><td>${esc(a.check_out||'-')}</td><td>${a.check_out?'Selesai':a.check_in?'Sedang bekerja':'-'}</td></tr>`).join('')||'<tr><td colspan="4">Belum ada data absensi.</td></tr>'}</tbody></table></div>`;}
  async function attendanceAction(field){
    const now=new Date(),time=now.toTimeString().slice(0,8),existing=attendance.find(a=>a.work_date===dateNow());
    let result;
    if(existing) result=await db.from('attendance').update({[field]:time}).eq('id',existing.id);
    else result=await db.from('attendance').insert({admin_id:admin.id,work_date:dateNow(),[field]:time});
    if(result.error)throw result.error;await refresh();render();toast(field==='check_in'?'Absen masuk berhasil':'Absen pulang berhasil');
  }
  function productsPage(){
    const cards=products.map(p=>`<article class="product-card"><div class="product-thumb">${p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.name)}">`:'🛍️'}</div><div class="product-info"><h3>${esc(p.name)}</h3><small>${esc(p.category)}</small><p>${esc(p.description||'Tidak ada deskripsi')}</p><div class="price">${rupiah(p.price*(1-(p.discount||0)/100))}${p.discount?`<span class="old-price">${rupiah(p.price)}</span>`:''}</div><small>Stok: ${p.stock} · Diskon: ${p.discount||0}%</small><div class="product-actions"><button class="small-btn" data-edit-product="${p.id}">Edit</button><button class="small-btn danger" data-delete-product="${p.id}">Hapus</button></div></div></article>`).join('');
    return pageHead('Upload Barang','Kelola produk yang ditampilkan di marketplace',`<button class="primary" id="addProductBtn">＋ Tambah Barang</button>`)+`<div class="toolbar"><input id="productSearch" placeholder="Cari nama barang..."></div><div id="productGrid" class="grid product-grid">${cards||'<p class="muted">Belum ada produk. Tambahkan produk pertama.</p>'}</div>`;
  }
  function stockPage(){return pageHead('Laporan Barang','Jumlah persediaan produk saat ini')+`<div class="table-wrap"><table><thead><tr><th>Nama Barang</th><th>Kategori</th><th>Stok Tersedia</th><th>Harga</th><th>Status</th></tr></thead><tbody>${products.map(p=>`<tr><td>${esc(p.name)}</td><td>${esc(p.category)}</td><td><b>${p.stock}</b></td><td>${rupiah(p.price)}</td><td><span class="status" style="${p.stock===0?'background:#fdecec;color:#bd3030':''}">${p.stock>0?'Tersedia':'Habis'}</span></td></tr>`).join('')||'<tr><td colspan="5">Belum ada produk.</td></tr>'}</tbody></table></div>`;}
  function customersPage(){return pageHead('Data Pelanggan','Tambahkan pelanggan dan lihat formulir pesanan',`<button class="primary" id="addCustomerBtn">＋ Tambah Pelanggan</button>`)+`<div class="table-wrap"><table><thead><tr><th>Nama</th><th>Email</th><th>Nomor HP</th><th>Alamat</th><th>Aksi</th></tr></thead><tbody>${customers.map(c=>`<tr><td>${esc(c.name)}</td><td>${esc(c.email||'-')}</td><td>${esc(c.phone||'-')}</td><td>${esc(c.address||'-')}</td><td><button class="small-btn danger" data-delete-customer="${c.id}">Hapus</button></td></tr>`).join('')||'<tr><td colspan="5">Belum ada pelanggan.</td></tr>'}</tbody></table></div>`;}
  function ordersPage(){return pageHead('Daftar Pesanan','Formulir pesanan pelanggan dan status transaksi',`<button class="primary" id="addOrderBtn">＋ Tambah Pesanan</button>`)+`<div class="table-wrap"><table><thead><tr><th>Pelanggan</th><th>Produk</th><th>Jumlah</th><th>Total</th><th>Status</th><th>Tanggal</th></tr></thead><tbody>${orders.map(o=>`<tr><td>${esc(o.customers?.name||'-')}</td><td>${esc(o.products?.name||'-')}</td><td>${o.quantity}</td><td>${rupiah(o.total)}</td><td><select data-order-status="${o.id}">${['menunggu','diproses','dikirim','selesai','dibatalkan'].map(s=>`<option ${o.status===s?'selected':''} value="${s}">${s}</option>`).join('')}</select></td><td>${new Date(o.created_at).toLocaleDateString('id-ID')}</td></tr>`).join('')||'<tr><td colspan="6">Belum ada pesanan.</td></tr>'}</tbody></table></div>`;}
  function buyersPage(){
    const bought=new Set(orders.filter(o=>!['menunggu','dibatalkan'].includes(o.status)).map(o=>o.customer_id));
    return pageHead('Jumlah Pembeli','Pelanggan unik yang memiliki pesanan diproses, dikirim, atau selesai')+`<section class="panel"><small>Total pembeli</small><h1 style="font-size:42px;color:var(--orange)">${bought.size}</h1><p class="muted">Dari ${customers.length} pelanggan terdaftar dan ${orders.length} seluruh pesanan.</p></section><h2>Daftar Pembeli</h2><div class="table-wrap"><table><thead><tr><th>Nama Pelanggan</th><th>Email</th><th>Jumlah Pesanan</th></tr></thead><tbody>${customers.filter(c=>bought.has(c.id)).map(c=>`<tr><td>${esc(c.name)}</td><td>${esc(c.email||'-')}</td><td>${orders.filter(o=>o.customer_id===c.id&&!['menunggu','dibatalkan'].includes(o.status)).length}</td></tr>`).join('')||'<tr><td colspan="3">Belum ada pembeli yang melakukan transaksi.</td></tr>'}</tbody></table></div>`;
  }
  function bindPage(){
    if(page === 'home'){
      const photoInput = $('adminPhotoInput');

      photoInput?.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if(!file) return;

        try {
          if(file.size > 3 * 1024 * 1024){
            throw Error('Ukuran foto maksimal 3 MB.');
          }

          if(!['image/jpeg','image/png','image/webp'].includes(file.type)){
            throw Error('Gunakan foto JPG, PNG, atau WEBP.');
          }

          const ext = file.name.split('.').pop().toLowerCase();
          const path = `admin-photos/${admin.id}/${crypto.randomUUID()}.${ext}`;

          // Upload foto ke Supabase Storage
          const upload = await db.storage
            .from('product-images')
            .upload(path, file, {upsert:false});

          if(upload.error) throw upload.error;

          // Ambil alamat foto
          const photoUrl = db.storage
            .from('product-images')
            .getPublicUrl(path).data.publicUrl;

          // Simpan alamat foto ke profil admin
          const update = await db
            .from('admin_profiles')
            .update({avatar_url: photoUrl})
            .eq('id', admin.id);

          if(update.error) throw update.error;

          // Perbarui data foto pada halaman
          admin.avatar_url = photoUrl;
          render();

          toast('Foto admin berhasil diperbarui.');

        } catch(err) {
          showError(err);
        }
      });
    }

    if(page==='attendance'){
      $('checkInBtn')?.addEventListener('click',()=>attendanceAction('check_in').catch(showError));
      $('checkOutBtn')?.addEventListener('click',()=>attendanceAction('check_out').catch(showError));
    }
    if(page==='products'){
      $('addProductBtn').onclick=()=>openProduct();
      $('productSearch').oninput=e=>document.querySelectorAll('.product-card').forEach(c=>c.hidden=!c.textContent.toLowerCase().includes(e.target.value.toLowerCase()));
      document.querySelectorAll('[data-edit-product]').forEach(b=>b.onclick=()=>openProduct(products.find(p=>p.id===b.dataset.editProduct)));
      document.querySelectorAll('[data-delete-product]').forEach(b=>b.onclick=()=>deleteProduct(b.dataset.deleteProduct));
    }
    if(page==='customers'){
      $('addCustomerBtn').onclick=()=>$('customerDialog').showModal();
      document.querySelectorAll('[data-delete-customer]').forEach(b=>b.onclick=()=>deleteCustomer(b.dataset.deleteCustomer));
    }
    if(page==='orders'){
      $('addOrderBtn').onclick=()=>openOrder();
      document.querySelectorAll('[data-order-status]').forEach(s=>s.onchange=()=>updateOrder(s.dataset.orderStatus,s.value));
    }
  }
  function openProduct(p){
    $('productForm').reset();$('productId').value=p?.id||'';$('productDialogTitle').textContent=p?'Edit Barang':'Tambah Barang';
    $('productName').value=p?.name||'';$('productCategory').value=p?.category||'';$('productPrice').value=p?.price||'';$('productDiscount').value=p?.discount||0;$('productStock').value=p?.stock??0;$('productDescription').value=p?.description||'';
    $('productDialog').showModal();
  }
  $('productForm').addEventListener('submit',async e=>{
    e.preventDefault();try{
      const id=$('productId').value,old=products.find(p=>p.id===id);let image_url=old?.image_url||null,file=$('productImage').files[0];
      if(file){if(file.size>3*1024*1024)throw Error('Ukuran foto maksimal 3 MB.');const ext=file.name.split('.').pop().toLowerCase(),path=`${admin.id}/${crypto.randomUUID()}.${ext}`;const up=await db.storage.from('product-images').upload(path,file,{upsert:false});if(up.error)throw up.error;image_url=db.storage.from('product-images').getPublicUrl(path).data.publicUrl;}
      const row={name:$('productName').value.trim(),category:$('productCategory').value.trim(),price:Number($('productPrice').value),discount:Number($('productDiscount').value||0),stock:Number($('productStock').value),description:$('productDescription').value.trim(),image_url};
      const r=id?await db.from('products').update(row).eq('id',id):await db.from('products').insert({...row,created_by:admin.id});
      if(r.error)throw r.error;$('productDialog').close();await refresh();render();toast('Data barang berhasil disimpan.');
    }catch(err){showError(err);}
  });
  async function deleteProduct(id){if(!confirm('Hapus barang ini?'))return;const r=await db.from('products').delete().eq('id',id);if(r.error)return showError(r.error);await refresh();render();toast('Barang dihapus.');}
  $('customerForm').addEventListener('submit',async e=>{e.preventDefault();try{const r=await db.from('customers').insert({name:$('customerName').value.trim(),email:$('customerEmail').value.trim()||null,phone:$('customerPhone').value.trim()||null,address:$('customerAddress').value.trim()||null,created_by:admin.id});if(r.error)throw r.error;$('customerDialog').close();await refresh();render();toast('Pelanggan berhasil ditambahkan.');}catch(err){showError(err);}});
  async function deleteCustomer(id){if(!confirm('Hapus pelanggan ini?'))return;const r=await db.from('customers').delete().eq('id',id);if(r.error)return showError(r.error);await refresh();render();toast('Pelanggan dihapus.');}
  function openOrder(){
    if(!customers.length||!products.length){toast('Tambahkan pelanggan dan produk terlebih dahulu.');return;}
    $('orderCustomer').innerHTML=customers.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('');
    $('orderProduct').innerHTML=products.map(p=>`<option value="${p.id}">${esc(p.name)} — ${rupiah(p.price*(1-(p.discount||0)/100))} (stok ${p.stock})</option>`).join('');
    $('orderDialog').showModal();
  }
  $('orderForm').addEventListener('submit',async e=>{
    e.preventDefault();try{
      const p=products.find(x=>x.id===$('orderProduct').value),qty=Number($('orderQty').value);
      if(!p||qty<1)throw Error('Pilih produk dan jumlah yang benar.');
      if(qty>p.stock)throw Error('Stok barang tidak mencukupi.');
      const unit=Math.round(p.price*(1-(p.discount||0)/100));
      const r=await db.from('orders').insert({customer_id:$('orderCustomer').value,product_id:p.id,quantity:qty,unit_price:unit,total:unit*qty,status:$('orderStatus').value,note:$('orderNote').value.trim()||null,created_by:admin.id});
      if(r.error)throw r.error;
      if(!['menunggu','dibatalkan'].includes($('orderStatus').value)){const upd=await db.from('products').update({stock:p.stock-qty}).eq('id',p.id);if(upd.error)throw upd.error;}
      $('orderDialog').close();await refresh();render();toast('Pesanan berhasil dicatat.');
    }catch(err){showError(err);}
  });
  async function updateOrder(id,status){const old=orders.find(o=>o.id===id);const wasCounted=old&&!['menunggu','dibatalkan'].includes(old.status),isCounted=!['menunggu','dibatalkan'].includes(status);const r=await db.from('orders').update({status}).eq('id',id);if(r.error)return showError(r.error);
    // Catatan: perubahan status tidak otomatis mengubah stok agar tidak terjadi pengurangan stok ganda.
    await refresh();render();toast('Status pesanan diperbarui.');
  }
  function showError(err){console.error(err);toast(err?.message||'Terjadi kesalahan. Periksa koneksi dan pengaturan Supabase.');}
  (async()=>{
    if(!configured){$('loginMessage').textContent='Isi SUPABASE_URL dan SUPABASE_ANON_KEY di config.js sebelum login.';return;}
    const {data}=await db.auth.getSession();if(data.session){admin=data.session.user;try{await enterApp();}catch(err){showLogin();showError(err);}}
  })();
})();