import Link from "next/link";

// Home (UI_UX_SPEC §6): what the system does, how long it takes, and the disclaimer.
export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-10 px-4 py-16 sm:px-6">
      <header className="flex flex-col gap-4">
        <p className="text-sm font-medium text-primary">คณะเทคโนโลยีสื่อสารมวลชน มทร.ธัญบุรี</p>
        <h1 className="text-3xl font-semibold leading-tight sm:text-4xl">
          ทักษะในเรซูเม่ของคุณ เหมาะกับกลุ่มอาชีพไหน และควรพัฒนาอะไรต่อ
        </h1>
        <p className="leading-relaxed text-muted">
          กรอกเรซูเม่ผ่านแบบฟอร์ม ระบบจะระบุทักษะ แนะนำกลุ่มอาชีพ 3 อันดับจาก 15 กลุ่มในงานด้านสื่อสารมวลชน
          และแสดงทักษะที่ยังไม่ได้ระบุ พร้อมแนวทางพัฒนา ไม่ต้องสมัครสมาชิก
        </p>
        <Link href="/analyze" className="self-start rounded-lg bg-primary px-6 py-3 font-medium text-white hover:bg-primary-dark">
          เริ่มวิเคราะห์
        </Link>
      </header>
      <ol className="grid gap-4 text-sm sm:grid-cols-4">
        {["กรอกเรซูเม่ 5 ขั้น", "ยืนยันทักษะ", "ดูกลุ่มอาชีพ 3 อันดับ", "ดูช่องว่างทักษะ"].map((t, i) => (
          <li key={t} className="rounded-xl border border-line bg-surface p-4">
            <span className="block text-xl font-semibold text-primary">{i + 1}</span>
            {t}
          </li>
        ))}
      </ol>
      <p className="text-xs text-muted">
        ผลลัพธ์เป็นคำแนะนำจากการวิเคราะห์ทักษะเทียบกับข้อมูลตลาดแรงงาน ไม่ใช่การรับประกันการได้งาน
      </p>
    </main>
  );
}
