import React from 'react';
import { Link } from 'react-router-dom';
import RankSeal from '../components/ui/RankSeal';

const HIGHLIGHTS = [
  {
    icon: 'cast_for_education',
    title: 'Kho bài giảng & Sheet học tập 2K9',
    desc: 'Hệ thống hoá đầy đủ bài giảng, chuyên đề, lịch trình học tập của các giáo viên luyện thi hàng đầu theo từng môn Toán · Lý · Hoá · Sinh · Anh · Văn · ĐGNL.',
  },
  {
    icon: 'library_books',
    title: 'Trọn bộ đề thi thử & chuyên đề chọn lọc',
    desc: 'Cập nhật liên tục đề thi thử trường chuyên, sở GD&ĐT toàn quốc kèm lời giải chi tiết và phân tích ma trận đề mới nhất 2027.',
  },
  {
    icon: 'timeline',
    title: 'Lộ trình & Công cụ tối ưu điểm số',
    desc: 'Kết hợp lộ trình ôn thi theo khối, sổ tay công thức cá nhân, tính điểm xét tuyển học bạ / THPT / ĐGNL và đua top bảng vàng mỗi ngày.',
  },
  {
    icon: 'verified',
    title: 'Huy hiệu Học viên VIP & Hỗ trợ ưu tiên',
    desc: 'Tài khoản được gắn nhãn VIP Combo 2K9, ưu tiên cập nhật tài liệu mới và hỗ trợ trực tiếp trong suốt mùa thi.',
  },
];

const CURRICULUM = [
  {
    phase: 'Chặng 1 · Nền tảng & Chuyên đề trọng tâm',
    badge: 'Lớp 12 · Học kỳ 1',
    items: [
      'Nắm chắc toàn bộ kiến thức SGK mới chương trình GDPT 2018 các môn xét tuyển',
      'Hệ thống bài tập phân dạng từ cơ bản đến vận dụng theo từng chuyên đề',
      'Tài liệu tóm tắt công thức, sơ đồ tư duy & bộ câu hỏi Đúng/Sai chuẩn cấu trúc mới',
    ],
  },
  {
    phase: 'Chặng 2 · Tổng ôn & Luyện đề thực chiến',
    badge: 'Học kỳ 2 · Tăng tốc',
    items: [
      'Luyện bộ đề thi thử các trường Chuyên & Sở GD&ĐT trên cả nước',
      'Chiến thuật phân bổ thời gian, xử lý câu hỏi trả lời ngắn & chống sai ngu',
      'Ôn luyện song song kỳ thi Đánh giá năng lực (HSA / APT) & Đánh giá tư duy (TSA)',
    ],
  },
  {
    phase: 'Chặng 3 · Về đích & Tối ưu nguyện vọng',
    badge: 'Tháng 5 – Tháng 7/2027',
    items: [
      'Bộ đề dự đoán & tủ sâu kiến thức trọng tâm sát ngày thi',
      'Phân tích phổ điểm, quy đổi điểm chuẩn và sắp xếp nguyện vọng đại học an toàn',
    ],
  },
];

export default function CourseComboHs12() {
  return (
    <div className="min-h-full bg-background text-foreground font-sans pb-24">
      {/* Hero Banner */}
      <section className="relative overflow-hidden border-b border-border bg-paper">
        <span
          aria-hidden="true"
          className="hanzi-watermark hidden lg:block absolute top-8 right-10 text-[130px] font-bold text-accent/8"
        >
          登科
        </span>

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
          <div className="max-w-3xl space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <RankSeal size="sm" icon="workspace_premium" label="Khóa học Đặc biệt · 2K9" />
              <span className="paper-chip bg-jade-soft text-jade border-jade-border font-bold">
                Mùa thi THPT 2027
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl lg:text-[2.6rem] font-display font-extrabold leading-tight tracking-tight text-foreground">
              COMBO ĐTHT – HS12 (2K9)
              <span className="block mt-1 text-primary">
                <span className="brush-underline">Chinh phục Đại học 2027</span>
              </span>
            </h1>

            <p className="text-secondary-text text-sm sm:text-base leading-relaxed max-w-2xl">
              Gói đồng hành toàn diện dành riêng cho học sinh lớp 12 (2K9): kết nối kho tài liệu chọn lọc, hệ thống bài giảng đa môn, lộ trình chiến lược và cộng đồng thi đua học tập mỗi ngày.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/hoc-online"
                className="btn-arena btn-arena-primary"
              >
                <span className="material-symbols-outlined text-lg" aria-hidden="true">
                  cast_for_education
                </span>
                <span>Vào Kho Học Online Ngay</span>
              </Link>

              <Link
                to="/library"
                className="btn-arena btn-arena-secondary"
              >
                <span className="material-symbols-outlined text-lg text-accent" aria-hidden="true">
                  folder_open
                </span>
                <span>Xem tài liệu miễn phí</span>
              </Link>

              <Link
                to="/khoa-hoc-free"
                className="btn-arena btn-arena-secondary"
              >
                <span className="material-symbols-outlined text-lg text-jade" aria-hidden="true">
                  school
                </span>
                <span>Khoá học Free</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-12">
        {/* Quyền lợi học viên */}
        <section>
          <div className="mb-6">
            <h2 className="text-xl sm:text-2xl font-display font-extrabold text-foreground">
              Quyền lợi trong gói COMBO ĐTHT 2K9
            </h2>
            <p className="text-xs sm:text-sm text-secondary-text mt-1">
              Tất cả công cụ và học liệu cần thiết để học sinh lớp 12 bứt phá điểm số
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {HIGHLIGHTS.map((item) => (
              <div
                key={item.title}
                className="paper-card paper-card-interactive p-5 flex items-start gap-4"
              >
                <div className="w-12 h-12 rounded-xl bg-primary-soft border border-primary/30 text-primary flex items-center justify-center no-shrink">
                  <span className="material-symbols-outlined text-2xl" aria-hidden="true">
                    {item.icon}
                  </span>
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-foreground mb-1">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-secondary-text leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Cấu trúc 3 chặng */}
        <section>
          <div className="mb-6">
            <h2 className="text-xl sm:text-2xl font-display font-extrabold text-foreground">
              Cấu trúc 3 chặng chinh phục Đại học
            </h2>
            <p className="text-xs sm:text-sm text-secondary-text mt-1">
              Lộ trình được thiết kế bài bản theo đúng nhịp học của học sinh 2K9
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {CURRICULUM.map((stage, idx) => (
              <div
                key={stage.phase}
                className="paper-card p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="w-8 h-8 rounded-lg bg-primary text-white font-display font-bold text-xs flex items-center justify-center tabular">
                      0{idx + 1}
                    </span>
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-gold-soft text-gold-dark border border-gold">
                      {stage.badge}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-base text-foreground mb-3">
                    {stage.phase}
                  </h3>
                  <ul className="space-y-2.5">
                    {stage.items.map((point) => (
                      <li
                        key={point}
                        className="flex items-start gap-2 text-xs sm:text-sm text-secondary-text leading-relaxed"
                      >
                        <span
                          className="material-symbols-outlined text-jade text-base no-shrink mt-0.5"
                          aria-hidden="true"
                        >
                          check
                        </span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
