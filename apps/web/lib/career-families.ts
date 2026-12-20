// What each career family does, for students choosing their target families (UI only).
// Example titles come from the collected job postings; families with too few postings
// use ESCO occupations (ADR 0014) and common Thai job-board titles.
export const FAMILY_INFO: Record<string, { what: string; examples: string }> = {
  CF01: { what: "วางแผน ถ่ายทำ และควบคุมการผลิตวิดีโอและภาพยนตร์", examples: "Videographer, Cameraman, Video Producer, ผู้กำกับ" },
  CF02: { what: "ตัดต่อ แก้สี ทำโมชันกราฟิกและเทคนิคพิเศษหลังถ่ายทำ", examples: "Video Editor, Motion Graphic Designer, VFX Artist, Colorist" },
  CF03: { what: "บันทึก ผสม และควบคุมเสียง ผลิตรายการวิทยุ/โทรทัศน์ และดูแลระบบออกอากาศ", examples: "Sound Engineer, Sound Designer, ช่างเทคนิคห้องส่ง, ผู้ประกาศ" },
  CF04: { what: "คิดแคมเปญ เขียนข้อความโฆษณา กำกับภาพลักษณ์งานโฆษณา และดูแลลูกค้า", examples: "Account Executive, Art Director, Copywriter, Creative Director" },
  CF05: { what: "สร้างคอนเทนต์และทำการตลาดบนโซเชียลมีเดียและช่องทางออนไลน์", examples: "Content Creator, Digital Marketing, Social Media Admin" },
  CF06: { what: "สื่อสารภาพลักษณ์องค์กร เขียนข่าวประชาสัมพันธ์ และดูแลการสื่อสารภายในและภายนอก", examples: "PR Officer, เจ้าหน้าที่สื่อสารองค์กร, Communication Officer" },
  CF07: { what: "ออกแบบสื่อภาพ ทั้งสื่อออนไลน์ สิ่งพิมพ์ และภาพประกอบ", examples: "Graphic Designer, Illustrator, E-commerce Graphic Designer" },
  CF08: { what: "ออกแบบและพัฒนาบรรจุภัณฑ์ ฉลาก และสิ่งพิมพ์ของสินค้า", examples: "Packaging Designer, Packaging Design Engineer, Product Designer" },
  CF09: { what: "เตรียมไฟล์ก่อนพิมพ์ ตรวจปรู๊ฟ และควบคุมการผลิตงานพิมพ์", examples: "ช่างพรีเพรส, ช่างพิมพ์ออฟเซ็ต/ดิจิทัล, ช่างเพลท" },
  CF10: { what: "พัฒนาเว็บไซต์และเว็บแอปพลิเคชัน ทั้ง Front-end, Back-end และ Full Stack", examples: "Full Stack Developer, Web Developer, Front-end / Back-end Developer, Software Engineer" },
  CF11: { what: "ออกแบบหน้าจอและประสบการณ์ใช้งานของเว็บและแอป", examples: "UX/UI Designer, Product Designer, Web Designer" },
  CF12: { what: "เขียนและดูแลเนื้อหาเว็บไซต์ และทำ SEO ให้ติดอันดับการค้นหา", examples: "SEO Specialist, Content Writer, Content Editor, Webmaster" },
  CF13: { what: "ออกแบบระบบเกม ด่าน และเนื้อหาในเกม และทดสอบคุณภาพเกม", examples: "Game Designer, Game Planner, Level Designer, Game Tester" },
  CF14: { what: "เขียนโปรแกรมพัฒนาเกมด้วย Game Engine", examples: "Game Developer, Game Programmer, Unity / Unreal Developer" },
  CF15: { what: "สร้างตัวละคร ฉาก และภาพเคลื่อนไหวสำหรับเกมและแอนิเมชัน", examples: "2D/3D Game Artist, 3D Modeler, Animator, Concept Artist" },
};
