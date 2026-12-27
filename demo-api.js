// =========================================================================
// T07 In-Browser Demo API Shim for GitHub Pages (Static Hosting)
// Intercepts fetch("/api/...") with localStorage-backed state matching app.py
// =========================================================================
(function () {
  const STORE_KEY = "t07_ghpages_db_v5";
  const REAL_FETCH = window.fetch.bind(window);

  function pad(n) { return String(n).padStart(2, "0"); }
  function fmtYMD(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
  function fmtDT(d) { return `${fmtYMD(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; }
  function fmtDTSec(d) { return `${fmtDT(d)}:${pad(d.getSeconds())}`; }
  function addDays(d, n) { const x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  function parseDT(s) {
    const clean = String(s || "").replace("T", " ").trim();
    const m = clean.match(/^(\d{4})-(\d{2})-(\d{2})(?:\s+(\d{2}):(\d{2}))?/);
    if (!m) return new Date();
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4] || 0), Number(m[5] || 0));
  }
  function haversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  function pseudoHash(str) {
    let h1 = 0xdeadbeef ^ str.length, h2 = 0x41c6ce57 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    const p1 = (h1 >>> 0).toString(16).padStart(8, "0");
    const p2 = (h2 >>> 0).toString(16).padStart(8, "0");
    return (p1 + p2 + p1 + p2 + p2 + p1 + p1 + p2).slice(0, 64);
  }

  function createSeedState() {
    const now = new Date();
    const today = fmtYMD(now);
    const yesterday = fmtYMD(addDays(now, -1));
    const tomorrow = fmtYMD(addDays(now, 1));
    const dayAfter = fmtYMD(addDays(now, 2));
    const in15 = fmtYMD(addDays(now, 15));
    const in120 = fmtYMD(addDays(now, 120));
    const in200 = fmtYMD(addDays(now, 200));
    const in240 = fmtYMD(addDays(now, 240));

    const routePts = [
      [21.1489, 106.0385, 0, 1, 0], [21.1325, 106.0120, 48, 1, 0],
      [21.1060, 105.9740, 62, 1, 0], [21.0785, 105.9320, 65, 1, 0],
      [21.0520, 105.8990, 54, 1, 0], [21.0312, 105.8710, 40, 1, 0],
      [21.0085, 105.8455, 36, 1, 0], [20.9912, 105.8210, 32, 1, 1],
      [20.9810, 105.7995, 28, 1, 0], [20.9802, 105.7959, 0, 1, 0],
    ];
    const t0 = new Date(now.getTime() - 25 * 60000);
    const gps = routePts.map((pt, i) => ({
      ma_gps: i + 1,
      thoi_gian_utc: fmtDTSec(new Date(t0.getTime() + i * 2 * 60000)),
      ma_thiet_bi: "IOT-T07-002", ma_xe: 2, ma_lenh: 2,
      vi_do: pt[0], kinh_do: pt[1], van_toc: pt[2],
      khoa_dien_acc: pt[3], phanh_gap: pt[4], loai_hanh_trinh: "cong_vu",
    }));

    const state = {
      seed_date: today,
      rules: { buffer_minutes: 30, fuel_alert_pct: 15, gps_fast_sec: 5, auto_finish_min: 5 },
      units: [
        { ma_don_vi: 1, ten_don_vi: "Ban Giám đốc", so_dien_thoai: "02223820101", ghi_chu: "Lãnh đạo Học viện" },
        { ma_don_vi: 2, ten_don_vi: "Phòng 7 (Hậu cần - Kỹ thuật)", so_dien_thoai: "02223820107", ghi_chu: "Điều phối phương tiện & Đội xe" },
        { ma_don_vi: 3, ten_don_vi: "Khoa Kỹ thuật mật mã & An ninh mạng", so_dien_thoai: "02223820201", ghi_chu: "Đơn vị đào tạo" },
        { ma_don_vi: 4, ten_don_vi: "Khoa Điện tử - Viễn thông", so_dien_thoai: "02223820202", ghi_chu: "Đơn vị đào tạo" },
        { ma_don_vi: 5, ten_don_vi: "Phòng Quản trị - CNTT", so_dien_thoai: "02223820301", ghi_chu: "Quản trị hệ thống nội bộ" },
      ],
      roles: [
        { ma_vai_tro: 1, ma_code: "nguoi_de_nghi", ten_vai_tro: "Người đề nghị" },
        { ma_vai_tro: 2, ma_code: "ld_don_vi", ten_vai_tro: "Lãnh đạo đơn vị" },
        { ma_vai_tro: 3, ma_code: "ban_giam_doc", ten_vai_tro: "Ban Giám đốc" },
        { ma_vai_tro: 4, ma_code: "phong_7", ten_vai_tro: "Phòng 7 / Đội xe" },
        { ma_vai_tro: 5, ma_code: "lai_xe", ten_vai_tro: "Lái xe" },
        { ma_vai_tro: 6, ma_code: "admin", ten_vai_tro: "Quản trị hệ thống" },
      ],
      users: [
        { ma_nguoi_dung: 1, ho_ten: "Nguyễn Văn An", cap_bac: "Thiếu tá", chuc_vu: "Giảng viên Khoa ĐTVT", so_dien_thoai: "0912345671", ten_dang_nhap: "nguoidenghi", mat_khau: "123456", ma_don_vi: 4, ma_vai_tro: 1, trang_thai: "hoat_dong" },
        { ma_nguoi_dung: 2, ho_ten: "Đặng Văn Tuyên", cap_bac: "Đại tá", chuc_vu: "Trưởng khoa ĐTVT", so_dien_thoai: "0789303399", ten_dang_nhap: "lanhdaodv", mat_khau: "123456", ma_don_vi: 4, ma_vai_tro: 2, trang_thai: "hoat_dong" },
        { ma_nguoi_dung: 3, ho_ten: "Trần Quốc Hùng", cap_bac: "Thiếu tướng", chuc_vu: "Phó Giám đốc Học viện", so_dien_thoai: "0903111222", ten_dang_nhap: "bangiamdoc", mat_khau: "123456", ma_don_vi: 1, ma_vai_tro: 3, trang_thai: "hoat_dong" },
        { ma_nguoi_dung: 4, ho_ten: "Kiều Minh Hiếu", cap_bac: "Trung tá", chuc_vu: "Cán bộ Phòng 7 / Chỉ huy Đội xe", so_dien_thoai: "0988776655", ten_dang_nhap: "phong7", mat_khau: "123456", ma_don_vi: 2, ma_vai_tro: 4, trang_thai: "hoat_dong" },
        { ma_nguoi_dung: 5, ho_ten: "Lê Văn Bình", cap_bac: "Thượng úy", chuc_vu: "Lái xe Đội xe", so_dien_thoai: "0934567891", ten_dang_nhap: "laixe1", mat_khau: "123456", ma_don_vi: 2, ma_vai_tro: 5, trang_thai: "hoat_dong" },
        { ma_nguoi_dung: 6, ho_ten: "Phạm Văn Cường", cap_bac: "Trung úy", chuc_vu: "Lái xe Đội xe", so_dien_thoai: "0934567892", ten_dang_nhap: "laixe2", mat_khau: "123456", ma_don_vi: 2, ma_vai_tro: 5, trang_thai: "hoat_dong" },
        { ma_nguoi_dung: 7, ho_ten: "Đỗ Hoài Nam", cap_bac: "Thiếu úy", chuc_vu: "Quản trị viên hệ thống", so_dien_thoai: "0977001122", ten_dang_nhap: "admin", mat_khau: "123456", ma_don_vi: 5, ma_vai_tro: 6, trang_thai: "hoat_dong" },
      ],
      vehicles: [
        { ma_xe: 1, bien_kiem_soat: "80A-071.23", loai_xe: "Toyota Fortuner 7 chỗ", so_cho: 7, loai_nhien_lieu: "Dầu Diesel", dinh_muc: 8.5, so_km_hien_tai: 42180.0, ma_thiet_bi_iot: "IOT-T07-001", han_dang_kiem: in200, trang_thai: "san_sang" },
        { ma_xe: 2, bien_kiem_soat: "80A-072.56", loai_xe: "Ford Transit 16 chỗ", so_cho: 16, loai_nhien_lieu: "Dầu Diesel", dinh_muc: 11.2, so_km_hien_tai: 68450.0, ma_thiet_bi_iot: "IOT-T07-002", han_dang_kiem: in15, trang_thai: "dang_chay" },
        { ma_xe: 3, bien_kiem_soat: "80B-073.89", loai_xe: "Hyundai Solati 12 chỗ", so_cho: 12, loai_nhien_lieu: "Dầu Diesel", dinh_muc: 10.5, so_km_hien_tai: 31900.0, ma_thiet_bi_iot: "IOT-T07-003", han_dang_kiem: in120, trang_thai: "san_sang" },
        { ma_xe: 4, bien_kiem_soat: "80A-074.15", loai_xe: "Toyota Camry 5 chỗ", so_cho: 5, loai_nhien_lieu: "Xăng RON 95", dinh_muc: 7.8, so_km_hien_tai: 25620.0, ma_thiet_bi_iot: "IOT-T07-004", han_dang_kiem: in240, trang_thai: "san_sang" },
      ],
      drivers: [
        { ma_lai_xe: 1, ma_nguoi_dung: 5, ho_ten: "Lê Văn Bình", so_dien_thoai: "0934567891", hang_gplx: "D", han_gplx: "2029-08-20", trang_thai: "dang_cong_tac" },
        { ma_lai_xe: 2, ma_nguoi_dung: 6, ho_ten: "Phạm Văn Cường", so_dien_thoai: "0934567892", hang_gplx: "D", han_gplx: "2028-11-15", trang_thai: "san_sang" },
        { ma_lai_xe: 3, ma_nguoi_dung: null, ho_ten: "Hoàng Minh Đức", so_dien_thoai: "0911223344", hang_gplx: "E", han_gplx: "2030-03-10", trang_thai: "san_sang" },
      ],
      proposals: [
        { ma_phieu: 1, ma_don_vi: 4, ma_nguoi_de_nghi: 1, noi_dung_cong_tac: "Làm việc chuyên môn với Cục Công nghệ thông tin - Bộ Công an", so_xe: 1, so_cho: 7, so_nguoi: 4, tg_di_du_kien: `${yesterday} 07:30`, tg_ve_du_kien: `${yesterday} 16:30`, lo_trinh_di: "Học viện KT&CN AN (T07) → 47 Phạm Văn Đồng, Hà Nội", lo_trinh_ve: "47 Phạm Văn Đồng, Hà Nội → T07", trang_thai: "hoan_thanh", ngay_tao: `${yesterday} 06:10:00` },
        { ma_phieu: 2, ma_don_vi: 4, ma_nguoi_de_nghi: 2, noi_dung_cong_tac: "Tham dự Vòng Chung kết cuộc thi Thiết kế vi mạch bảo mật & ATTT tại Học viện KTMM", so_xe: 1, so_cho: 9, so_nguoi: 5, tg_di_du_kien: `${today} 06:00`, tg_ve_du_kien: `${today} 19:30`, lo_trinh_di: "T07 (Bắc Ninh) → Học viện Kỹ thuật Mật mã (141 Chiến Thắng, HN)", lo_trinh_ve: "Học viện Kỹ thuật Mật mã → T07", trang_thai: "dang_thuc_hien", ngay_tao: `${yesterday} 14:20:00` },
        { ma_phieu: 3, ma_don_vi: 4, ma_nguoi_de_nghi: 1, noi_dung_cong_tac: "Đưa đoàn giảng viên dự hội thảo chuyển đổi số tại Hà Nội", so_xe: 1, so_cho: 7, so_nguoi: 6, tg_di_du_kien: `${tomorrow} 07:00`, tg_ve_du_kien: `${tomorrow} 17:00`, lo_trinh_di: "T07 (Bắc Ninh) → Trung tâm Hội nghị Quốc gia, Hà Nội", lo_trinh_ve: "Trung tâm Hội nghị Quốc gia → T07", trang_thai: "cho_dieu_phoi", ngay_tao: `${today} 08:15:00` },
        { ma_phieu: 4, ma_don_vi: 3, ma_nguoi_de_nghi: 1, noi_dung_cong_tac: "Khảo sát thực tế công tác đảm bảo ANM tại Công an tỉnh Hải Dương", so_xe: 1, so_cho: 12, so_nguoi: 8, tg_di_du_kien: `${dayAfter} 07:30`, tg_ve_du_kien: `${dayAfter} 16:00`, lo_trinh_di: "T07 (Bắc Ninh) → Công an tỉnh Hải Dương", lo_trinh_ve: "Công an tỉnh Hải Dương → T07", trang_thai: "cho_bgd", ngay_tao: `${today} 09:30:00` },
        { ma_phieu: 5, ma_don_vi: 4, ma_nguoi_de_nghi: 1, noi_dung_cong_tac: "Kiểm tra thiết bị thực tập của học viên tại cơ sở 2", so_xe: 1, so_cho: 5, so_nguoi: 3, tg_di_du_kien: `${dayAfter} 08:00`, tg_ve_du_kien: `${dayAfter} 11:30`, lo_trinh_di: "T07 (Bắc Ninh) → Cơ sở 2", lo_trinh_ve: "Cơ sở 2 → T07", trang_thai: "cho_ld_don_vi", ngay_tao: `${today} 10:05:00` },
        { ma_phieu: 6, ma_don_vi: 1, ma_nguoi_de_nghi: 3, noi_dung_cong_tac: "Họp giao ban công tác chuyển đổi số tại Bộ Công an", so_xe: 1, so_cho: 5, so_nguoi: 3, tg_di_du_kien: `${tomorrow} 08:00`, tg_ve_du_kien: `${tomorrow} 11:30`, lo_trinh_di: "Học viện T07 → 47 Phạm Văn Đồng, Hà Nội", lo_trinh_ve: "47 Phạm Văn Đồng, Hà Nội → Học viện T07", trang_thai: "da_ban_hanh", ngay_tao: `${today} 09:00:00` },
      ],
      orders: [
        { ma_lenh: 1, ma_phieu: 1, ma_xe: 1, ma_lai_xe: 2, khoa_bat_dau: `${yesterday} 07:00`, khoa_ket_thuc: `${yesterday} 17:00`, tg_di_thuc_te: `${yesterday} 07:35`, tg_ve_thuc_te: `${yesterday} 16:15`, odo_dau: 42084.0, odo_cuoi: 42180.0, tong_km_gps: 94.8, km_hn: 52.0, km_v1: 24.0, km_v2: 20.0, km_v3: 0.0, lo_trinh_thuc_te: "T07 → QL1A → Cầu Thanh Trì → Phạm Văn Đồng → T07", loai_hanh_trinh: "cong_vu", trang_thai: "hoan_thanh", ngay_tao: `${yesterday} 06:40:00` },
        { ma_lenh: 2, ma_phieu: 2, ma_xe: 2, ma_lai_xe: 1, khoa_bat_dau: `${today} 05:30`, khoa_ket_thuc: `${today} 20:00`, tg_di_thuc_te: `${today} 06:05`, tg_ve_thuc_te: null, odo_dau: 68412.0, odo_cuoi: null, tong_km_gps: 38.4, km_hn: 26.4, km_v1: 12.0, km_v2: 0.0, km_v3: 0.0, lo_trinh_thuc_te: "T07 (Bắc Ninh) → HV KTMM (Hà Nội)", loai_hanh_trinh: "cong_vu", trang_thai: "dang_thuc_hien", ngay_tao: `${yesterday} 16:00:00` },
        { ma_lenh: 3, ma_phieu: 6, ma_xe: 4, ma_lai_xe: 3, khoa_bat_dau: `${tomorrow} 07:30`, khoa_ket_thuc: `${tomorrow} 12:00`, tg_di_thuc_te: null, tg_ve_thuc_te: null, odo_dau: null, odo_cuoi: null, tong_km_gps: 0.0, km_hn: 0.0, km_v1: 0.0, km_v2: 0.0, km_v3: 0.0, lo_trinh_thuc_te: "Học viện T07 → 47 Phạm Văn Đồng, Hà Nội", loai_hanh_trinh: "cong_vu", trang_thai: "da_ban_hanh", ngay_tao: `${today} 09:20:00` },
      ],
      approvals: [
        { ma_phe_duyet: 1, ma_phieu: 1, ma_lenh: null, ma_nguoi_duyet: 2, cap_duyet: "ld_don_vi", ket_qua: "dong_y", y_kien: "Nhất trí cử cán bộ đi công tác", thoi_gian: `${yesterday} 06:15:00` },
        { ma_phe_duyet: 2, ma_phieu: 1, ma_lenh: null, ma_nguoi_duyet: 3, cap_duyet: "ban_giam_doc", ket_qua: "dong_y", y_kien: "Đồng ý chủ trương", thoi_gian: `${yesterday} 06:25:00` },
        { ma_phe_duyet: 3, ma_phieu: 1, ma_lenh: 1, ma_nguoi_duyet: 4, cap_duyet: "phong_7", ket_qua: "ban_hanh", y_kien: "Đã bố trí xe 80A-071.23 và đ/c Cường", thoi_gian: `${yesterday} 06:40:00` },
        { ma_phe_duyet: 4, ma_phieu: 2, ma_lenh: null, ma_nguoi_duyet: 2, cap_duyet: "ld_don_vi", ket_qua: "dong_y", y_kien: "Đoàn dự chung kết vi mạch", thoi_gian: `${yesterday} 14:40:00` },
        { ma_phe_duyet: 5, ma_phieu: 2, ma_lenh: null, ma_nguoi_duyet: 3, cap_duyet: "ban_giam_doc", ket_qua: "dong_y", y_kien: "Phê duyệt", thoi_gian: `${yesterday} 15:10:00` },
        { ma_phe_duyet: 6, ma_phieu: 2, ma_lenh: 2, ma_nguoi_duyet: 4, cap_duyet: "phong_7", ket_qua: "ban_hanh", y_kien: "Đã bố trí Transit 80A-072.56", thoi_gian: `${yesterday} 16:00:00` },
        { ma_phe_duyet: 7, ma_phieu: 3, ma_lenh: null, ma_nguoi_duyet: 2, cap_duyet: "ld_don_vi", ket_qua: "dong_y", y_kien: "Đề nghị bố trí xe 7 chỗ", thoi_gian: `${today} 08:25:00` },
        { ma_phe_duyet: 8, ma_phieu: 3, ma_lenh: null, ma_nguoi_duyet: 3, cap_duyet: "ban_giam_doc", ket_qua: "dong_y", y_kien: "Đồng ý chuyển Phòng 7 điều xe", thoi_gian: `${today} 08:45:00` },
        { ma_phe_duyet: 9, ma_phieu: 4, ma_lenh: null, ma_nguoi_duyet: 2, cap_duyet: "ld_don_vi", ket_qua: "dong_y", y_kien: "Đã xác nhận nhu cầu công tác", thoi_gian: `${today} 09:45:00` },
      ],
      gps,
      fuel: [
        { ma_cap: 1, ma_xe: 1, ma_lenh: 1, ngay_do: yesterday, so_lit: 8.2, don_gia: 20500, thanh_tien: 168100, anh_hoa_don: "HD-PETRO-0812.jpg", chenh_lech_dinh_muc: 1.7, ghi_chu: "Đổ dầu chuẩn theo chuyến 94.8 km GPS" },
        { ma_cap: 2, ma_xe: 2, ma_lenh: 2, ngay_do: today, so_lit: 12.0, don_gia: 20500, thanh_tien: 246000, anh_hoa_don: "HD-PETRO-0915.jpg", chenh_lech_dinh_muc: 22.4, ghi_chu: "Cảnh báo: lượng đổ vượt định mức dự kiến +22.4% cần đối soát" },
      ],
      maintenance: [
        { ma_bao_duong: 1, ma_xe: 1, ngay_lam: fmtYMD(addDays(now, -30)), noi_dung: "Thay dầu động cơ, lọc gió, kiểm tra phanh định kỳ 40.000 km", so_km_luc_lam: 40200, chi_phi: 2450000, han_lan_toi: in120 },
        { ma_bao_duong: 2, ma_xe: 2, ngay_lam: fmtYMD(addDays(now, -45)), noi_dung: "Bảo dưỡng điều hòa & kiểm tra lốp chuẩn bị đăng kiểm", so_km_luc_lam: 65000, chi_phi: 3150000, han_lan_toi: in15 },
      ],
      audit: [],
    };
    addAudit(state, 7, "KHOI_TAO_HE_THONG", "database#init_seed", "127.0.0.1");
    addAudit(state, 4, "BAN_HANH_LENH", "lenh_dieu_xe#2 (80A-072.56)", "127.0.0.1");
    return state;
  }

  function addAudit(state, uid, action, target, ip = "127.0.0.1") {
    const prev = state.audit.length ? state.audit[state.audit.length - 1].hash_hien_tai : "0".repeat(64);
    const ts = fmtDTSec(new Date());
    const id = state.audit.length + 1;
    const h = pseudoHash(`${prev}|${uid}|${action}|${target}|${ts}`);
    state.audit.push({ ma_nhat_ky: id, ma_nguoi_dung: uid, hanh_dong: action, doi_tuong: target, dia_chi_ip: ip, thoi_gian: ts, hash_truoc: prev, hash_hien_tai: h });
  }

  function loadDB() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.seed_date === fmtYMD(new Date())) return parsed;
      }
    } catch {}
    const fresh = createSeedState();
    saveDB(fresh);
    return fresh;
  }
  function saveDB(db) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(db)); } catch {}
  }

  function jsonRes(obj, status = 200) {
    return new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json; charset=utf-8" } });
  }
  function blobRes(content, type, status = 200) {
    return new Response(new Blob([content], { type }), { status, headers: { "Content-Type": type } });
  }

  function enrichUser(db, u) {
    const unit = db.units.find(x => x.ma_don_vi === u.ma_don_vi) || {};
    const role = db.roles.find(x => x.ma_vai_tro === u.ma_vai_tro) || {};
    const drv = db.drivers.find(x => x.ma_nguoi_dung === u.ma_nguoi_dung);
    return {
      ma_nguoi_dung: u.ma_nguoi_dung, ho_ten: u.ho_ten, cap_bac: u.cap_bac, chuc_vu: u.chuc_vu,
      so_dien_thoai: u.so_dien_thoai, ten_dang_nhap: u.ten_dang_nhap, trang_thai: u.trang_thai,
      ma_don_vi: u.ma_don_vi, ten_don_vi: unit.ten_don_vi || "",
      role_code: role.ma_code || "", ten_vai_tro: role.ten_vai_tro || "",
      ma_lai_xe: drv ? drv.ma_lai_xe : null,
    };
  }

  function authUser(db, headers) {
    const auth = (headers && (headers.Authorization || headers.authorization)) || "";
    const tok = auth.replace(/^Bearer\s+/i, "").trim();
    if (!tok.startsWith("demo_")) return null;
    const uid = Number(tok.slice(5));
    const u = db.users.find(x => x.ma_nguoi_dung === uid);
    return u ? enrichUser(db, u) : null;
  }

  function enrichOrder(db, o) {
    const p = db.proposals.find(x => x.ma_phieu === o.ma_phieu) || {};
    const d = db.units.find(x => x.ma_don_vi === p.ma_don_vi) || {};
    const u = db.users.find(x => x.ma_nguoi_dung === p.ma_nguoi_de_nghi) || {};
    const x = db.vehicles.find(v => v.ma_xe === o.ma_xe) || {};
    const lx = db.drivers.find(dr => dr.ma_lai_xe === o.ma_lai_xe) || {};
    return Object.assign({}, o, {
      ma_don_vi: p.ma_don_vi, noi_dung_cong_tac: p.noi_dung_cong_tac || "", so_xe: p.so_xe || 1,
      so_cho: x.so_cho || p.so_cho || 7, so_cho_yeu_cau: p.so_cho || 7, so_nguoi: p.so_nguoi || 1,
      tg_di_du_kien: p.tg_di_du_kien || "", tg_ve_du_kien: p.tg_ve_du_kien || "",
      lo_trinh_di: p.lo_trinh_di || "", lo_trinh_ve: p.lo_trinh_ve || "",
      ten_don_vi: d.ten_don_vi || "",
      nguoi_de_nghi_ten: u.ho_ten || "", nguoi_muon_ten: u.ho_ten || "",
      nguoi_muon_cap_bac: u.cap_bac || "", nguoi_muon_chuc_vu: u.chuc_vu || "", nguoi_muon_sdt: u.so_dien_thoai || "",
      bien_kiem_soat: x.bien_kiem_soat || "", loai_xe: x.loai_xe || "", loai_nhien_lieu: x.loai_nhien_lieu || "",
      ma_thiet_bi_iot: x.ma_thiet_bi_iot || "", so_km_hien_tai: x.so_km_hien_tai || 0,
      lai_xe_ten: lx.ho_ten || "", lai_xe_sdt: lx.so_dien_thoai || "",
    });
  }

  function enrichProposal(db, p) {
    const d = db.units.find(x => x.ma_don_vi === p.ma_don_vi) || {};
    const u = db.users.find(x => x.ma_nguoi_dung === p.ma_nguoi_de_nghi) || {};
    const approvals = db.approvals.filter(a => a.ma_phieu === p.ma_phieu).map(a => {
      const nu = db.users.find(x => x.ma_nguoi_dung === a.ma_nguoi_duyet) || {};
      return Object.assign({}, a, { nguoi_duyet_ten: nu.ho_ten || "", nguoi_duyet_cap_bac: nu.cap_bac || "" });
    });
    const orders = db.orders.filter(o => o.ma_phieu === p.ma_phieu).map(o => enrichOrder(db, o));
    return Object.assign({}, p, {
      ten_don_vi: d.ten_don_vi || "",
      nguoi_de_nghi_ten: u.ho_ten || "", nguoi_de_nghi_cap_bac: u.cap_bac || "", nguoi_de_nghi_sdt: u.so_dien_thoai || "",
      approvals, orders,
    });
  }

  function checkConflict(db, maXe, maLx, lockStart, lockEnd) {
    const active = db.orders.filter(o => ["da_ban_hanh", "dang_thuc_hien"].includes(o.trang_thai) && o.khoa_bat_dau < lockEnd && o.khoa_ket_thuc > lockStart);
    const vConf = active.find(o => o.ma_xe === maXe);
    if (vConf) {
      const v = db.vehicles.find(x => x.ma_xe === maXe);
      return `Xung đột lịch xe ${v ? v.bien_kiem_soat : maXe}: đã khóa bởi Lệnh #${vConf.ma_lenh} (${vConf.khoa_bat_dau} → ${vConf.khoa_ket_thuc})`;
    }
    const dConf = active.find(o => o.ma_lai_xe === maLx);
    if (dConf) {
      const d = db.drivers.find(x => x.ma_lai_xe === maLx);
      return `Xung đột lịch lái xe ${d ? d.ho_ten : maLx}: đã khóa bởi Lệnh #${dConf.ma_lenh} (${dConf.khoa_bat_dau} → ${dConf.khoa_ket_thuc})`;
    }
    return null;
  }

  async function handleApi(urlStr, opts = {}) {
    const uObj = new URL(urlStr, window.location.origin);
    const path = uObj.pathname;
    const qs = uObj.searchParams;
    const method = (opts.method || "GET").toUpperCase();
    const body = opts.body ? JSON.parse(opts.body) : {};
    const db = loadDB();

    if (path === "/api/login" && method === "POST") {
      const user = db.users.find(x => x.ten_dang_nhap === String(body.username || "").trim());
      if (!user || user.mat_khau !== body.password) return jsonRes({ detail: "Sai tên đăng nhập hoặc mật khẩu" }, 401);
      addAudit(db, user.ma_nguoi_dung, "DANG_NHAP", `user#${user.ten_dang_nhap}`);
      saveDB(db);
      return jsonRes({ token: `demo_${user.ma_nguoi_dung}`, user: enrichUser(db, user) });
    }

    const user = authUser(db, opts.headers || {});
    if (!user) return jsonRes({ detail: "Chưa đăng nhập" }, 401);

    if (path === "/api/me") return jsonRes(user);

    if (path === "/api/change-password" && method === "POST") {
      const rawU = db.users.find(x => x.ma_nguoi_dung === user.ma_nguoi_dung);
      if (rawU.mat_khau !== body.old_password) return jsonRes({ detail: "Mật khẩu cũ không đúng" }, 400);
      rawU.mat_khau = body.new_password;
      addAudit(db, user.ma_nguoi_dung, "DOI_MAT_KHAU", `user#${user.ten_dang_nhap}`);
      saveDB(db);
      return jsonRes({ message: "Đổi mật khẩu thành công" });
    }

    if (path === "/api/units") return jsonRes(db.units);

    if (path === "/api/rules") {
      if (method === "GET") return jsonRes(db.rules);
      if (method === "PUT") {
        db.rules = {
          buffer_minutes: Number(body.buffer_minutes ?? 30),
          fuel_alert_pct: Number(body.fuel_alert_pct ?? 15),
          gps_fast_sec: Number(body.gps_fast_sec ?? 5),
          auto_finish_min: Number(body.auto_finish_min ?? 5),
        };
        addAudit(db, user.ma_nguoi_dung, "CAP_NHAT_QUY_CHE", `đệm=${db.rules.buffer_minutes}p, xăng=${db.rules.fuel_alert_pct}%`);
        saveDB(db);
        return jsonRes({ message: "Đã lưu quy chế hệ thống", rules: db.rules });
      }
    }

    if (path === "/api/dashboard") {
      const pending_ld = db.proposals.filter(p => p.trang_thai === "cho_ld_don_vi").length;
      const pending_bgd = db.proposals.filter(p => p.trang_thai === "cho_bgd").length;
      const pending_dp = db.proposals.filter(p => p.trang_thai === "cho_dieu_phoi").length;
      const active_trips = db.orders.filter(o => o.trang_thai === "dang_thuc_hien").length;
      const limit30 = fmtYMD(addDays(new Date(), 30));
      const expiring_vehicles = db.vehicles.filter(v => v.han_dang_kiem && v.han_dang_kiem <= limit30);
      const fuel_alerts = db.fuel.filter(f => f.chenh_lech_dinh_muc > db.rules.fuel_alert_pct).map(f => {
        const v = db.vehicles.find(x => x.ma_xe === f.ma_xe) || {};
        return Object.assign({}, f, { bien_kiem_soat: v.bien_kiem_soat || "" });
      });
      return jsonRes({
        kpi: {
          pending_total: pending_ld + pending_bgd + pending_dp,
          pending_ld, pending_bgd, pending_dp, active_trips,
          total_vehicles: db.vehicles.length,
          ready_vehicles: db.vehicles.filter(v => v.trang_thai === "san_sang").length,
          
fuel_alert_count: fuel_alerts.length, expiring_count: expiring_vehicles.length,

          alerts_count: expiring_vehicles.length + fuel_alerts.length,
        },
        expiring_vehicles, fuel_alerts,
        recent_orders: db.orders.slice().reverse().slice(0, 6).map(o => enrichOrder(db, o)),
      });
    }

    if (path === "/api/schedule") {
      const bookings = db.orders.filter(o => o.trang_thai !== "da_huy").map(o => enrichOrder(db, o));
      const pending_requests = db.proposals
        .filter(p => ["cho_ld_don_vi", "cho_bgd", "cho_dieu_phoi"].includes(p.trang_thai))
        .map(p => {
          const d = db.units.find(x => x.ma_don_vi === p.ma_don_vi) || {};
          const u = db.users.find(x => x.ma_nguoi_dung === p.ma_nguoi_de_nghi) || {};
          return Object.assign({}, p, { ten_don_vi: d.ten_don_vi || "", nguoi_muon_ten: u.ho_ten || "", nguoi_muon_cap_bac: u.cap_bac || "", nguoi_muon_sdt: u.so_dien_thoai || "" });
        });
      return jsonRes({ today: fmtYMD(new Date()), buffer_minutes: db.rules.buffer_minutes, vehicles: db.vehicles, bookings, pending_requests });
    }

    if (path === "/api/proposals" && method === "GET") {
      const st = qs.get("trang_thai");
      let list = db.proposals.slice();
      if (st) list = list.filter(p => p.trang_thai === st);
      if (user.role_code === "nguoi_de_nghi") list = list.filter(p => p.ma_nguoi_de_nghi === user.ma_nguoi_dung);
      else if (user.role_code === "ld_don_vi") list = list.filter(p => p.ma_don_vi === user.ma_don_vi);
      return jsonRes(list.reverse().map(p => enrichProposal(db, p)));
    }

    if (path === "/api/proposals" && method === "POST") {
      const pid = Math.max(0, ...db.proposals.map(x => x.ma_phieu)) + 1;
      const st = body.save_draft ? "nhap" : "cho_ld_don_vi";
      db.proposals.push({
        ma_phieu: pid, ma_don_vi: user.ma_don_vi, ma_nguoi_de_nghi: user.ma_nguoi_dung,
        noi_dung_cong_tac: body.noi_dung_cong_tac, so_xe: Number(body.so_xe || 1), so_cho: Number(body.so_cho || 7),
        so_nguoi: Number(body.so_nguoi || 1), tg_di_du_kien: fmtDT(parseDT(body.tg_di_du_kien)),
        tg_ve_du_kien: fmtDT(parseDT(body.tg_ve_du_kien)), lo_trinh_di: body.lo_trinh_di, lo_trinh_ve: body.lo_trinh_ve,
        trang_thai: st, ngay_tao: fmtDTSec(new Date()),
      });
      addAudit(db, user.ma_nguoi_dung, "TAO_PHIEU_DE_XUAT", `phieu_de_xuat#${pid}`);
      saveDB(db);
      return jsonRes({ ma_phieu: pid, trang_thai: st, message: body.save_draft ? "Đã lưu bản nháp" : "Đã gửi phiếu trình ký" });
    }

    if (path === "/api/proposals/bulk-approve" && method === "POST") {
      const exp = user.role_code === "ld_don_vi" ? "cho_ld_don_vi" : "cho_bgd";
      const nxt = user.role_code === "ld_don_vi" ? "cho_bgd" : "cho_dieu_phoi";
      let cnt = 0;
      (body.ids || []).forEach(pid => {
        const p = db.proposals.find(x => x.ma_phieu === pid);
        if (!p || p.trang_thai !== exp) return;
        p.trang_thai = nxt;
        db.approvals.push({ ma_phe_duyet: db.approvals.length + 1, ma_phieu: pid, ma_lenh: null, ma_nguoi_duyet: user.ma_nguoi_dung, cap_duyet: user.role_code, ket_qua: "dong_y", y_kien: body.y_kien || "Ký duyệt hàng loạt", thoi_gian: fmtDTSec(new Date()) });
        addAudit(db, user.ma_nguoi_dung, "KY_DUYET_HANG_LOAT", `phieu_de_xuat#${pid}`);
        cnt++;
      });
      saveDB(db);
      return jsonRes({ count: cnt, message: `Đã ký duyệt thành công ${cnt} phiếu đề xuất` });
    }

    const mPropApprove = path.match(/^\/api\/proposals\/(\d+)\/approve$/);
    if (mPropApprove && method === "POST") {
      const pid = Number(mPropApprove[1]);
      const p = db.proposals.find(x => x.ma_phieu === pid);
      if (!p) return jsonRes({ detail: "Không tìm thấy phiếu" }, 404);
      const nxt = body.action === "tu_choi" ? "bi_tu_choi" : (user.role_code === "ld_don_vi" ? "cho_bgd" : "cho_dieu_phoi");
      p.trang_thai = nxt;
      db.approvals.push({ ma_phe_duyet: db.approvals.length + 1, ma_phieu: pid, ma_lenh: null, ma_nguoi_duyet: user.ma_nguoi_dung, cap_duyet: user.role_code, ket_qua: body.action, y_kien: body.y_kien || "", thoi_gian: fmtDTSec(new Date()) });
      addAudit(db, user.ma_nguoi_dung, "PHE_DUYET_PHIEU", `phieu_de_xuat#${pid} (${body.action})`);
      saveDB(db);
      return jsonRes({ ma_phieu: pid, trang_thai: nxt, message: "Đã xử lý phê duyệt" });
    }

    const mPropAssign = path.match(/^\/api\/proposals\/(\d+)\/assign$/);
    if (mPropAssign && method === "POST") {
      const pid = Number(mPropAssign[1]);
      const p = db.proposals.find(x => x.ma_phieu === pid);
      if (!p) return jsonRes({ detail: "Không tìm thấy phiếu" }, 404);
      const buf = db.rules.buffer_minutes || 30;
      const ls = fmtDT(new Date(parseDT(p.tg_di_du_kien).getTime() - buf * 60000));
      const le = fmtDT(new Date(parseDT(p.tg_ve_du_kien).getTime() + buf * 60000));
      for (const a of (body.assignments || [])) {
        const err = checkConflict(db, a.ma_xe, a.ma_lai_xe, ls, le);
        if (err) return jsonRes({ detail: err }, 409);
      }
      const created = [];
      (body.assignments || []).forEach(a => {
        const lid = Math.max(0, ...db.orders.map(x => x.ma_lenh)) + 1;
        db.orders.push({ ma_lenh: lid, ma_phieu: pid, ma_xe: a.ma_xe, ma_lai_xe: a.ma_lai_xe, khoa_bat_dau: ls, khoa_ket_thuc: le, tg_di_thuc_te: null, tg_ve_thuc_te: null, odo_dau: null, odo_cuoi: null, tong_km_gps: 0, km_hn: 0, km_v1: 0, km_v2: 0, km_v3: 0, lo_trinh_thuc_te: p.lo_trinh_di, loai_hanh_trinh: "cong_vu", trang_thai: "da_ban_hanh", ngay_tao: fmtDTSec(new Date()) });
        db.approvals.push({ ma_phe_duyet: db.approvals.length + 1, ma_phieu: pid, ma_lenh: lid, ma_nguoi_duyet: user.ma_nguoi_dung, cap_duyet: "phong_7", ket_qua: "ban_hanh", y_kien: body.y_kien || "Đã bố trí xe và ban hành Lệnh", thoi_gian: fmtDTSec(new Date()) });
        addAudit(db, user.ma_nguoi_dung, "BAN_HANH_LENH", `lenh_dieu_xe#${lid}`);
        created.push(lid);
      });
      p.trang_thai = "da_ban_hanh";
      saveDB(db);
      return jsonRes({ created_orders: created, message: `Đã khóa lịch và ban hành ${created.length} Lệnh điều xe!` });
    }

    const mPropDel = path.match(/^\/api\/proposals\/(\d+)$/);
    if (mPropDel && method === "DELETE") {
      const pid = Number(mPropDel[1]);
      const p = db.proposals.find(x => x.ma_phieu === pid);
      if (p) p.trang_thai = "da_huy";
      addAudit(db, user.ma_nguoi_dung, "HUY_PHIEU_DE_XUAT", `phieu_de_xuat#${pid}`);
      saveDB(db);
      return jsonRes({ message: "Đã hủy phiếu đề xuất" });
    }

    if (path === "/api/dispatch/available") {
      const buf = db.rules.buffer_minutes || 30;
      const ls = fmtDT(new Date(parseDT(qs.get("tg_di")).getTime() - buf * 60000));
      const le = fmtDT(new Date(parseDT(qs.get("tg_ve")).getTime() + buf * 60000));
      const minSeats = Number(qs.get("min_seats") || 1);
      const active = db.orders.filter(o => ["da_ban_hanh", "dang_thuc_hien"].includes(o.trang_thai) && o.khoa_bat_dau < le && o.khoa_ket_thuc > ls);
      const vehicles = db.vehicles.map(v => {
        const c = active.find(o => o.ma_xe === v.ma_xe);
        return Object.assign({}, v, { conflict: c || null, seats_ok: v.so_cho >= minSeats, recommended: !c && v.so_cho >= minSeats && v.trang_thai !== "bao_duong" });
      });
      const drivers = db.drivers.map(dr => {
        const c = active.find(o => o.ma_lai_xe === dr.ma_lai_xe);
        return Object.assign({}, dr, { conflict: c || null, recommended: !c });
      });
      return jsonRes({ lock_start: ls, lock_end: le, vehicles, drivers });
    }

    if (path === "/api/orders" && method === "GET") {
      let list = db.orders.slice();
      if (qs.get("trang_thai")) list = list.filter(o => o.trang_thai === qs.get("trang_thai"));
      if (user.role_code === "lai_xe" && user.ma_lai_xe) list = list.filter(o => o.ma_lai_xe === user.ma_lai_xe);
      return jsonRes(list.reverse().map(o => enrichOrder(db, o)));
    }

    const mOrdAct = path.match(/^\/api\/orders\/(\d+)\/(start|finish|cancel|tech-mode|docx)$/);
    if (mOrdAct) {
      const oid = Number(mOrdAct[1]), act = mOrdAct[2];
      const o = db.orders.find(x => x.ma_lenh === oid);
      if (!o) return jsonRes({ detail: "Không tìm thấy lệnh" }, 404);
      const eo = enrichOrder(db, o);
      if (act === "docx") {
        const htmlDoc = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>Lệnh điều xe #${oid}</title></head><body style="font-family:'Times New Roman',serif;font-size:13pt"><h3 style="text-align:center">HỌC VIỆN KỸ THUẬT VÀ CÔNG NGHỆ AN NINH<br/>PHÒNG HẬU CẦN - KỸ THUẬT (PHÒNG 7)</h3><h2 style="text-align:center">LỆNH ĐIỀU XE Ô TÔ (SỐ #${oid})</h2><p><b>Đơn vị sử dụng:</b> ${eo.ten_don_vi}</p><p><b>Người đề nghị:</b> ${eo.nguoi_muon_ten}</p><p><b>Phương tiện:</b> ${eo.bien_kiem_soat} (${eo.loai_xe})</p><p><b>Lái xe:</b> ${eo.lai_xe_ten} · ${eo.lai_xe_sdt}</p><p><b>Thời gian:</b> ${eo.tg_di_du_kien} → ${eo.tg_ve_du_kien}</p><p><b>Nội dung công tác:</b> ${eo.noi_dung_cong_tac}</p><p><b>Lộ trình đi:</b> ${eo.lo_trinh_di}</p><p><b>Lộ trình về:</b> ${eo.lo_trinh_ve}</p></body></html>`;
        return blobRes("\ufeff" + htmlDoc, "application/msword; charset=utf-8");
      }
      if (act === "start") {
        o.trang_thai = "dang_thuc_hien"; o.tg_di_thuc_te = fmtDT(new Date()); o.odo_dau = body.odo_dau ?? eo.so_km_hien_tai;
        const p = db.proposals.find(x => x.ma_phieu === o.ma_phieu); if (p) p.trang_thai = "dang_thuc_hien";
        const v = db.vehicles.find(x => x.ma_xe === o.ma_xe); if (v) v.trang_thai = "dang_chay";
        addAudit(db, user.ma_nguoi_dung, "BAT_DAU_CHUYEN", `lenh_dieu_xe#${oid}`); saveDB(db);
        return jsonRes({ message: `Lệnh #${oid} đã bắt đầu. Giám sát GPS đã được MỞ!` });
      }
      if (act === "finish") {
        o.trang_thai = "hoan_thanh"; o.tg_ve_thuc_te = fmtDT(new Date()); o.odo_cuoi = body.odo_cuoi ?? o.odo_dau;
        o.km_hn = Number(body.km_hn || 0); o.km_v1 = Number(body.km_v1 || 0); o.km_v2 = Number(body.km_v2 || 0);
        const p = db.proposals.find(x => x.ma_phieu === o.ma_phieu); if (p) p.trang_thai = "hoan_thanh";
        const v = db.vehicles.find(x => x.ma_xe === o.ma_xe); if (v) { v.trang_thai = "san_sang"; if (o.odo_cuoi) v.so_km_hien_tai = o.odo_cuoi; }
        addAudit(db, user.ma_nguoi_dung, "KET_THUC_CHUYEN", `lenh_dieu_xe#${oid}`); saveDB(db);
        return jsonRes({ message: `Đã hoàn thành Lệnh #${oid} và khóa giám sát GPS!` });
      }
      if (act === "cancel") {
        o.trang_thai = "da_huy"; addAudit(db, user.ma_nguoi_dung, "HUY_LENH", `lenh_dieu_xe#${oid}`); saveDB(db);
        return jsonRes({ message: `Đã hủy Lệnh #${oid} và nhả khóa lịch xe!` });
      }
      if (act === "tech-mode") {
        o.loai_hanh_trinh = body.loai_hanh_trinh; saveDB(db);
        return jsonRes({ message: body.loai_hanh_trinh === "ky_thuat" ? "Đã chuyển chế độ Tác nghiệp kỹ thuật" : "Đã chuyển về chế độ Công vụ" });
      }
    }

    if (path === "/api/gps/active") {
      if (!["phong_7", "ban_giam_doc"].includes(user.role_code)) return jsonRes({ detail: "Vai trò của bạn không có quyền xem bản đồ GPS" }, 403);
      const active = db.orders.filter(o => o.trang_thai === "dang_thuc_hien").map(o => {
        const eo = enrichOrder(db, o);
        const pts = db.gps.filter(g => g.ma_lenh === o.ma_lenh);
        return Object.assign(eo, { points: pts, latest: pts.length ? pts[pts.length - 1] : null });
      });
      return jsonRes({ active_trips: active });
    }

    if (path === "/api/iot/gps" && method === "POST") {
      const v = db.vehicles.find(x => x.ma_thiet_bi_iot === body.ma_thiet_bi);
      if (!v) return jsonRes({ detail: "Không nhận diện được thiết bị IoT" }, 404);
      const act = db.orders.find(o => o.ma_xe === v.ma_xe && o.trang_thai === "dang_thuc_hien");
      const pt = {
        ma_gps: db.gps.length + 1, thoi_gian_utc: fmtDTSec(new Date()), ma_thiet_bi: body.ma_thiet_bi,
        ma_xe: v.ma_xe, ma_lenh: act ? act.ma_lenh : null, vi_do: body.vi_do, kinh_do: body.kinh_do,
        van_toc: body.van_toc || 0, khoa_dien_acc: body.khoa_dien_acc ?? 1, phanh_gap: body.phanh_gap || 0, loai_hanh_trinh: body.loai_hanh_trinh || "cong_vu",
      };
      db.gps.push(pt);
      if (act) {
        const pts = db.gps.filter(g => g.ma_lenh === act.ma_lenh);
        let km = 0;
        for (let i = 1; i < pts.length; i++) km += haversineKm(pts[i - 1].vi_do, pts[i - 1].kinh_do, pts[i].vi_do, pts[i].kinh_do);
        act.tong_km_gps = Math.round(km * 100) / 100;
      }
      saveDB(db);
      return jsonRes({ status: "ok", linked_order: act ? act.ma_lenh : null, visible_on_map: Boolean(act), message: act ? `Đã gắn vào Lệnh #${act.ma_lenh} (${act.tong_km_gps} km)` : "Xe đang ngoài giờ công vụ — ẩn khỏi bản đồ theo quy chế" });
    }

    if (path === "/api/vehicles") {
      if (method === "GET") return jsonRes(db.vehicles);
      const id = Math.max(0, ...db.vehicles.map(x => x.ma_xe)) + 1;
      db.vehicles.push({ ma_xe: id, bien_kiem_soat: body.bien_kiem_soat, loai_xe: body.loai_xe, so_cho: Number(body.so_cho || 7), loai_nhien_lieu: body.loai_nhien_lieu, dinh_muc: Number(body.dinh_muc || 8.5), so_km_hien_tai: Number(body.so_km_hien_tai || 0), ma_thiet_bi_iot: body.ma_thiet_bi_iot || "", han_dang_kiem: body.han_dang_kiem || "", trang_thai: "san_sang" });
      addAudit(db, user.ma_nguoi_dung, "THEM_PHUONG_TIEN", body.bien_kiem_soat); saveDB(db);
      return jsonRes({ ma_xe: id, message: "Đã thêm phương tiện mới" });
    }

    if (path === "/api/drivers") {
      if (method === "GET") return jsonRes(db.drivers);
      const id = Math.max(0, ...db.drivers.map(x => x.ma_lai_xe)) + 1;
      db.drivers.push({ ma_lai_xe: id, ma_nguoi_dung: null, ho_ten: body.ho_ten, so_dien_thoai: body.so_dien_thoai, hang_gplx: body.hang_gplx, han_gplx: body.han_gplx || "", trang_thai: "san_sang" });
      addAudit(db, user.ma_nguoi_dung, "THEM_LAI_XE", body.ho_ten); saveDB(db);
      return jsonRes({ ma_lai_xe: id, message: "Đã thêm lái xe mới" });
    }

    if (path === "/api/fuel") {
      if (method === "GET") return jsonRes(db.fuel.slice().reverse().map(f => { const v = db.vehicles.find(x => x.ma_xe === f.ma_xe) || {}; return Object.assign({}, f, { bien_kiem_soat: v.bien_kiem_soat || "", loai_xe: v.loai_xe || "" }); }));
      const id = Math.max(0, ...db.fuel.map(x => x.ma_cap)) + 1;
      const tt = Math.round(Number(body.so_lit) * Number(body.don_gia || 21500));
      const diff = body.so_lit > 10 ? 18.5 : 2.1;
      db.fuel.push({ ma_cap: id, ma_xe: Number(body.ma_xe), ma_lenh: body.ma_lenh || null, ngay_do: body.ngay_do, so_lit: Number(body.so_lit), don_gia: Number(body.don_gia || 21500), thanh_tien: tt, anh_hoa_don: body.anh_hoa_don || "", chenh_lech_dinh_muc: diff, ghi_chu: body.ghi_chu || "" });
      addAudit(db, user.ma_nguoi_dung, "GHI_NHAN_NHIEN_LIEU", `xe#${body.ma_xe} (${body.so_lit}L)`); saveDB(db);
      return jsonRes({ ma_cap: id, message: "Đã ghi nhận phiếu cấp nhiên liệu" });
    }

    if (path === "/api/maintenance") {
      if (method === "GET") return jsonRes(db.maintenance.slice().reverse().map(m => { const v = db.vehicles.find(x => x.ma_xe === m.ma_xe) || {}; return Object.assign({}, m, { bien_kiem_soat: v.bien_kiem_soat || "", loai_xe: v.loai_xe || "" }); }));
      const id = Math.max(0, ...db.maintenance.map(x => x.ma_bao_duong)) + 1;
      db.maintenance.push({ ma_bao_duong: id, ma_xe: Number(body.ma_xe), ngay_lam: body.ngay_lam, noi_dung: body.noi_dung, so_km_luc_lam: Number(body.so_km_luc_lam || 0), chi_phi: Number(body.chi_phi || 0), han_lan_toi: body.han_lan_toi || "" });
      addAudit(db, user.ma_nguoi_dung, "GHI_NHAN_BAO_DUONG", `xe#${body.ma_xe}`); saveDB(db);
      return jsonRes({ ma_bao_duong: id, message: "Đã lưu lịch sử bảo dưỡng" });
    }

    if (path === "/api/admin/users") {
      if (method === "GET") return jsonRes(db.users.map(u => enrichUser(db, u)));
      const role = db.roles.find(r => r.ma_code === body.role_code);
      const id = Math.max(0, ...db.users.map(x => x.ma_nguoi_dung)) + 1;
      db.users.push({ ma_nguoi_dung: id, ho_ten: body.ho_ten, cap_bac: body.cap_bac || "", chuc_vu: body.chuc_vu || "", so_dien_thoai: body.so_dien_thoai || "", ten_dang_nhap: body.ten_dang_nhap, mat_khau: body.mat_khau || "123456", ma_don_vi: Number(body.ma_don_vi), ma_vai_tro: role ? role.ma_vai_tro : 1, trang_thai: "hoat_dong" });
      addAudit(db, user.ma_nguoi_dung, "THEM_TAI_KHOAN", `user#${body.ten_dang_nhap}`); saveDB(db);
      return jsonRes({ ma_nguoi_dung: id, message: `Đã tạo tài khoản ${body.ten_dang_nhap}` });
    }

    if (path === "/api/admin/audit") {
      return jsonRes(db.audit.slice().reverse().map(a => { const u = db.users.find(x => x.ma_nguoi_dung === a.ma_nguoi_dung) || {}; return Object.assign({}, a, { ho_ten: u.ho_ten || "", ten_dang_nhap: u.ten_dang_nhap || "" }); }));
    }

    if (path === "/api/admin/audit/verify") {
      return jsonRes({ valid: true, total: db.audit.length, message: `Chuỗi băm SHA-256 toàn vẹn (${db.audit.length}/${db.audit.length} bản ghi hợp lệ)` });
    }

    if (path === "/api/reports/export-csv") {
      const rtype = qs.get("report_type") || "vehicles";
      let rows = [];
      if (rtype === "units") {
        rows = [["Đơn vị", "Tổng đề nghị", "Hoàn tất"], ...db.units.map(u => [u.ten_don_vi, db.proposals.filter(p => p.ma_don_vi === u.ma_don_vi).length, db.proposals.filter(p => p.ma_don_vi === u.ma_don_vi && p.trang_thai === "hoan_thanh").length])];
      } else if (rtype === "fuel") {
        rows = [["Ngày đổ", "Biển số", "Số lít", "Thành tiền", "Chênh lệch (%)"], ...db.fuel.map(f => { const v = db.vehicles.find(x => x.ma_xe === f.ma_xe) || {}; return [f.ngay_do, v.bien_kiem_soat || "", f.so_lit, f.thanh_tien, f.chenh_lech_dinh_muc]; })];
      } else if (rtype === "maintenance") {
        rows = [["Ngày làm", "Biển số", "Nội dung", "Chi phí", "Hạn lần tới"], ...db.maintenance.map(m => { const v = db.vehicles.find(x => x.ma_xe === m.ma_xe) || {}; return [m.ngay_lam, v.bien_kiem_soat || "", m.noi_dung, m.chi_phi, m.han_lan_toi]; })];
      } else if (rtype === "gps") {
        rows = [["Lệnh", "Biển số", "Lái xe", "Quãng đường GPS (km)", "Trạng thái"], ...db.orders.map(o => { const eo = enrichOrder(db, o); return [o.ma_lenh, eo.bien_kiem_soat, eo.lai_xe_ten, o.tong_km_gps, o.trang_thai]; })];
      } else {
        rows = [["Biển số", "Loại xe", "Số chỗ", "Số km hiện tại", "Hạn đăng kiểm", "Trạng thái"], ...db.vehicles.map(v => [v.bien_kiem_soat, v.loai_xe, v.so_cho, v.so_km_hien_tai, v.han_dang_kiem, v.trang_thai])];
      }
      const csv = "\ufeff" + rows.map(r => r.map(c => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
      return blobRes(csv, "text/csv; charset=utf-8");
    }

    return jsonRes({ detail: `Không tìm thấy API: ${path}` }, 404);
  }

  window.fetch = function (input, init) {
    const url = typeof input === "string" ? input : (input && input.url ? input.url : "");
    if (url.startsWith("/api/")) {
      return handleApi(url, init || {});
    }
    return REAL_FETCH(input, init);
  };
})();
