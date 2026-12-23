/* แหล่งเรียนรู้ของแต่ละหน่วย: แก้หรือเพิ่มได้เลย
   รูปแบบ  เลขหน่วย: [ ['ชื่อเรื่อง', 'ที่มา', 'ลิงก์'], ... ]
   ชนิดของลิงก์ (คลิป / ลองเล่น / 3 มิติ / เว็บไซต์) เว็บดูจากลิงก์ให้เอง
   ตรวจลิงก์ทั้งหมดว่ายังเปิดได้: node build/check_links.mjs */
const yt = id => 'https://www.youtube.com/watch?v=' + id;
const phet = id => 'https://phet.colorado.edu/th/simulations/' + id;
const IPST = 'สสวท. Project 14';

window.LINKS = {

/* คณิตศาสตร์พื้นฐานอาชีพ ปวช. */
'20000-1401': {
 1: [['อัตราส่วน', IPST, yt('zUjZEEyZr80')], ['อัตราส่วนของจำนวนหลาย ๆ จำนวน', IPST, yt('LA0Fu_AaWmg')], ['อัตราส่วนและสัดส่วน', 'PhET', phet('ratio-and-proportion')]],
 2: [['สัดส่วน', IPST, yt('gR0yZnnJXd8')], ['โจทย์ปัญหาเกี่ยวกับสัดส่วน', IPST, yt('0w-x2wY4hX8')], ['สัดส่วนผกผัน', IPST, yt('fEJBzGZfHx4')]],
 3: [['ร้อยละ', IPST, yt('W4oEx0crpw4')], ['โจทย์ปัญหาร้อยละ', IPST, yt('EIaIVUQePno')], ['ร้อยละ ฉบับสั้น', 'NockAcademy', yt('eVXTsTd5Gdw')]],
 4: [['การแปรผัน', 'TruePlookpanya', yt('vgNwmW6gqEg')], ['สรุปการแปรผันทุกแบบ', 'สอบติด พิชิตคณิตศาสตร์', yt('2r-NdOHhUHo')], ['สัดส่วนผกผัน (พื้นฐานของแปรผกผัน)', IPST, yt('fEJBzGZfHx4')]],
 5: [['การแก้สมการเชิงเส้นตัวแปรเดียว ตอนที่ 1', IPST, yt('X0SSEFANabs')], ['การแก้สมการเชิงเส้นตัวแปรเดียว ตอนที่ 2', IPST, yt('y1mdDGDCyjg')], ['โจทย์ปัญหาสมการ', IPST, yt('XiCtWVxf3DY')], ['ตาชั่งสมการ', 'PhET', phet('equality-explorer')]],
 6: [['รู้จักระบบสมการเชิงเส้นสองตัวแปร', IPST, yt('-eXNHrJwR-A')], ['การแก้ระบบสมการ ตอนที่ 1', IPST, yt('vnXIPsijIRc')], ['การแก้ระบบสมการ ตอนที่ 2', IPST, yt('4DsIz7QQxyc')], ['โจทย์ปัญหาระบบสมการ', IPST, yt('RvWgjH99IT4')]],
 7: [['ข้อมูลและประเภทของข้อมูล', IPST, yt('HfKebb93QkY')], ['คำถามทางสถิติ', IPST, yt('2RPVmtZ6APs')], ['ตัวเลขสถิติของประเทศไทย', 'สำนักงานสถิติแห่งชาติ', 'https://www.nso.go.th/']],
 8: [['ตารางแจกแจงความถี่', IPST, yt('GSwLO1prgak')], ['ฮิสโทแกรม', IPST, yt('7JXogBvbCPg')], ['ความถี่สะสมและความถี่สัมพัทธ์', 'TUENONG', yt('Dc0pGrlMDPE')]],
 9: [['ค่าเฉลี่ยเลขคณิต', IPST, yt('e8Tm22-gr7Q')], ['มัธยฐาน', 'NockAcademy', yt('Wq0OPartznI')], ['ฐานนิยม', 'NockAcademy', yt('_mb-M3QRons')], ['ค่ากลางกับการกระจายของข้อมูล', 'PhET', phet('center-and-variability')]],
 10: [['เปอร์เซ็นไทล์ เดไซล์ ควอร์ไทล์', 'TUENONG', yt('l0Ys1vpGv04')], ['การวัดตำแหน่งของข้อมูล', 'OBEC Content Center', yt('AG0me6L-KEQ')], ['แผนภาพกล่อง', IPST, yt('BoHfE1hTELU')]],
 11: [['พิสัยและส่วนเบี่ยงเบนมาตรฐาน', 'TUENONG', yt('m1n0c4TRs88')], ['ส่วนเบี่ยงเบนมาตรฐาน', 'SmartMathPro', yt('aT8IFCohFus')], ['การกระจายกับค่ากลางของข้อมูล', IPST, yt('foJD-SNT2zc')]]
},

/* วิทยาศาสตร์เพื่ออาชีพอุตสาหกรรม ปวช. */
'20000-1302': {
 1: [['ความไม่แน่นอนในการวัด', IPST, yt('RcVX-ACkkb8')], ['เลขนัยสำคัญ', IPST, yt('8dDzVzWm3vE')], ['การรวมเวกเตอร์', 'PhET', phet('vector-addition')], ['หน่วยวัดและการสอบเทียบ', 'สถาบันมาตรวิทยาแห่งชาติ', 'https://www.nimt.or.th/']],
 2: [['หาแรงลัพธ์ด้วยการเขียนเวกเตอร์', IPST, yt('-cZ-m-aMtIc')], ['หาแรงลัพธ์ด้วยการคำนวณ', IPST, yt('lfUkpJZg8Xs')], ['แรงเสียดทาน', IPST, yt('Jy5f_GqMOfg')], ['แรงและการเคลื่อนที่', 'PhET', phet('forces-and-motion-basics')]],
 3: [['สมดุลกล', IPST, yt('eq_DuRQLHYg')], ['โมเมนต์ของแรง', IPST, yt('Aypvhg3cjNs')], ['คานสมดุล', 'PhET', phet('balancing-act')]],
 4: [['อัตราเร็วและความเร็วขณะหนึ่ง', IPST, yt('1WCfHGylqeU')], ['สมการการเคลื่อนที่แนวตรง', IPST, yt('-2mAL8BPqDI')], ['การตกแบบเสรี', IPST, yt('YquvV_KTbYE')], ['การเคลื่อนที่แบบโพรเจกไทล์', 'PhET', phet('projectile-motion')]],
 5: [['งานเนื่องจากแรงคงตัว', IPST, yt('WAjYsBexalc')], ['กำลัง', IPST, yt('3rVKw2JvLzE')], ['กฎการอนุรักษ์พลังงานกล', IPST, yt('58qcC8e3IwM')], ['พลังงานจากการเล่นสเก็ต', 'PhET', phet('energy-skate-park-basics')]],
 6: [['ส่วนประกอบของคลื่น', IPST, yt('wo145P66Tl4')], ['การสะท้อนของคลื่น', IPST, yt('npkZI8XGLjI')], ['การหักเหของคลื่น', IPST, yt('D12ESUtccAY')], ['คลื่นในเส้นเชือก', 'PhET', phet('wave-on-a-string')]],
 7: [['สเปกตรัมคลื่นแม่เหล็กไฟฟ้า', IPST, yt('5XQLttIRHh8')], ['การใช้ประโยชน์คลื่นแม่เหล็กไฟฟ้า', IPST, yt('T3EyKAij6UE')], ['โมเลกุลและแสง', 'PhET', phet('molecules-and-light')]],
 8: [['พลังงานทดแทน', IPST, yt('7H75WURWHQk')], ['โรงไฟฟ้าพลังน้ำ', 'กฟผ. (EGATTV)', yt('WqC3yamo8Yk')], ['โซลาร์บนหลังคา', 'ห้องช่าง 3 มิติ', 'chang/elec/#rooftop'], ['รูปแบบและการเปลี่ยนแปลงของพลังงาน', 'PhET', phet('energy-forms-and-changes')]]
},

/* คณิตศาสตร์อุตสาหกรรม ปวช. */
'20000-1402': {
 1: [['องศา เรเดียน และทิศทางการหมุน', 'TUENONG', yt('FyX__CJ2v1w')], ['วิธีเปลี่ยนองศาเป็นเรเดียน', 'Yuzututor', yt('BzZa1-Or_Xw')], ['สำรวจมุมบนวงกลม', 'PhET', phet('trig-tour')]],
 2: [['ความหมายของอัตราส่วนตรีโกณมิติ', IPST, yt('qfBl4MLwebU')], ['อัตราส่วนตรีโกณมิติของมุมแหลม', IPST, yt('4YwmWR027Y4')], ['นำไปใช้แก้ปัญหา ตอนที่ 1', IPST, yt('-jMpb2ITvYo')], ['นำไปใช้แก้ปัญหา ตอนที่ 2', IPST, yt('d5CSgYOn9Gc')]],
 3: [['วงกลมหนึ่งหน่วย', IPST, yt('1mwpIsRhe1Y')], ['ฟังก์ชันไซน์และโคไซน์', IPST, yt('FlXbSxoME44')], ['ค่าของไซน์และโคไซน์', IPST, yt('MdPHIPA-oAs')], ['สำรวจมุมบนวงกลม', 'PhET', phet('trig-tour')]],
 4: [['กฎของโคไซน์', IPST, yt('JDi1pe9MEQM')], ['กฎของไซน์', IPST, yt('DC-mvMrdpzM')], ['สรุปกฎของไซน์และโคไซน์', 'TUENONG', yt('77bMI-xBV9Q')]],
 5: [['ความหมายและขนาดของเมทริกซ์', IPST, yt('eXr01ZtyCXs')], ['การบวกและลบเมทริกซ์', IPST, yt('I2N1P4_r1r0')], ['วิธีคูณเมทริกซ์ด้วยเมทริกซ์', 'TUENONG', yt('oy6WqDwdXQc')]],
 6: [['ดีเทอร์มิแนนต์ 2×2 และ 3×3', 'TUENONG', yt('eAZjBbN9_Rs')], ['หาดีเทอร์มิแนนต์ด้วยทฤษฎีบท', IPST, yt('KVe8j0FpN8Q')], ['แก้ระบบสมการด้วยเมทริกซ์', IPST, yt('BC955p2-1Vc')]]
},

/* ธุรกิจเบื้องต้น ปวช. */
'20001-1003': {
 1: [['ความรู้เบื้องต้นเกี่ยวกับธุรกิจ', 'ดร.ขจร', yt('NN9PulFEn3E')], ['บทเรียนออนไลน์สำหรับผู้ประกอบการ', 'กรมพัฒนาธุรกิจการค้า', 'https://dbdacademy.dbd.go.th/']],
 2: [['บริษัทกับห้างหุ้นส่วนต่างกันอย่างไร', 'TAXBugnoms', yt('qv17FwLvR_8')], ['6 ขั้นตอนจดทะเบียนนิติบุคคล', 'กรมพัฒนาธุรกิจการค้า', yt('onPRDEU7iVo')], ['ข้อมูลการจดทะเบียนธุรกิจ', 'กรมพัฒนาธุรกิจการค้า', 'https://www.dbd.go.th/']],
 3: [['จรรยาบรรณและคุณสมบัติของผู้ประกอบธุรกิจ', 'อาจารย์พัฒนเดช', yt('Aq83W4WBOjo')], ['จรรยาบรรณวิชาชีพของผู้ประกอบการ', 'KruPalmTC', yt('AsBwq95TxE4')]],
 4: [['วิวัฒนาการของระบบเงินตรา', 'THE STANDARD WEALTH', yt('Uw-5UTBd4f0')], ['กำเนิดธนบัตรไทย', 'Bizcuit', yt('gCrsSu3fgRA')], ['ความรู้เรื่องเงินและระบบการเงิน', 'ธนาคารแห่งประเทศไทย', 'https://www.bot.or.th/th/home.html']],
 5: [['ธุรกิจ SME ไทยหาเงินลงทุนจากไหน', 'Thai PBS', yt('yCiy3CTp6jk')], ['การเข้าถึงแหล่งเงินทุนเพื่อ SMEs', 'SME D Bank', yt('AyCSo0mzWck')]],
 6: [['สสว. มีบริการอะไรบ้าง', 'สสว.', yt('qozi3VZFQhg')], ['สำนักงานส่งเสริมวิสาหกิจขนาดกลางและขนาดย่อม', 'สสว.', 'https://www.sme.go.th/'], ['กรมส่งเสริมอุตสาหกรรม', 'กระทรวงอุตสาหกรรม', 'https://www.diprom.go.th/']],
 7: [['Business Model Canvas คืออะไร', 'ตลาดหลักทรัพย์ฯ', yt('b3cE2fMgCBU')], ['SWOT Analysis', 'ตลาดหลักทรัพย์ฯ', yt('FkaCW00qMHk')], ['เขียนแผนธุรกิจใน 20 นาที', 'Bank Sitthinunt', yt('2MwaDuJwVpk')]],
 8: [['อีคอมเมิร์ซคืออะไร', 'ETDA', yt('nkczu_h9r-Y')], ['พาณิชย์อิเล็กทรอนิกส์ ตอนย่อยที่ 2', 'depa', yt('dlOlVz7Hq2E')], ['ซื้อขายออนไลน์อย่างปลอดภัย', 'ETDA', 'https://www.etda.or.th/th/']]
},

/* คณิตศาสตร์อุตสาหกรรม ปวส. */
'30000-1407': {
 1: [['ระยะทางระหว่างจุดสองจุด', IPST, yt('Nz1XL17W804')], ['จุดกึ่งกลาง', IPST, yt('UdNoEcrlDvQ')], ['ความชันของเส้นตรง', IPST, yt('YU9oOxrBIaQ')]],
 2: [['กราฟและสมการเส้นตรง', IPST, yt('-HfsgGp0iUU')], ['ระยะห่างระหว่างเส้นตรงกับจุด', IPST, yt('6wYWtznPMrw')], ['กราฟของสมการเชิงเส้น', 'PhET', phet('graphing-lines')]],
 3: [['ภาคตัดกรวยคืออะไร', IPST, yt('3SX9DvIQYXw')], ['กราฟและสมการวงกลม', IPST, yt('3jqsm9Z9Ytw')], ['เครื่องวาดกราฟ', 'GeoGebra', 'https://www.geogebra.org/graphing?lang=th']],
 4: [['กราฟและสมการพาราโบลา', IPST, yt('9YjFRAHEIW0')], ['สรุปพาราโบลา', 'TUENONG', yt('ORJsfkllQnI')], ['กราฟกำลังสอง', 'PhET', phet('graphing-quadratics')]],
 5: [['กราฟและสมการวงรี', IPST, yt('TNCh66PlF0o')], ['สรุปวงรี', 'TUENONG', yt('FwSZE5Z5hsU')], ['เครื่องวาดกราฟ', 'GeoGebra', 'https://www.geogebra.org/graphing?lang=th']],
 6: [['กราฟและสมการไฮเพอร์โบลา', IPST, yt('p9syvFgSxAQ')], ['สรุปไฮเพอร์โบลา', 'TUENONG', yt('Mwux0Rlu2hA')], ['แยกชนิดภาคตัดกรวยจากสมการ', IPST, yt('yrPoRihASvg')]],
 7: [['ฟังก์ชัน โดเมน และเรนจ์', IPST, yt('OhF2rGDEA3g')], ['สรุปความสัมพันธ์และฟังก์ชัน', 'SmartMathPro', yt('470KJ3cIEFU')], ['ตัวสร้างฟังก์ชัน', 'PhET', phet('function-builder')]],
 8: [['เลขยกกำลัง', IPST, yt('Zi42_3EIhXo')], ['ฟังก์ชันเอกซ์โพเนนเชียล', IPST, yt('JEkRPMQOtzI')], ['ฟังก์ชันลอการิทึม', IPST, yt('qwW8OV08yOo')]],
 9: [['วงกลมหนึ่งหน่วย', IPST, yt('1mwpIsRhe1Y')], ['กราฟไซน์และโคไซน์', IPST, yt('D4ku-zpoEFQ')], ['ใช้ตรีโกณมิติแก้ปัญหา', IPST, yt('6JSr6687qEA')], ['สำรวจมุมบนวงกลม', 'PhET', phet('trig-tour')]]
},

/* คณิตศาสตร์และสถิติเพื่องานอาชีพ ปวส. */
'30000-1401': {
 1: [['ความหมายของสถิติศาสตร์และข้อมูล', IPST, yt('jFEoYMxBJoY')], ['ข้อมูลและประเภทของข้อมูล', IPST, yt('HfKebb93QkY')], ['ตัวเลขสถิติของประเทศไทย', 'สำนักงานสถิติแห่งชาติ', 'https://www.nso.go.th/']],
 2: [['ค่าเฉลี่ยและค่าเฉลี่ยถ่วงน้ำหนัก', IPST, yt('e8Tm22-gr7Q')], ['สรุปค่ากลางใน 8 นาที', 'สอบติด พิชิตคณิตศาสตร์', yt('hh4bwyHtAu0')], ['ค่ากลางกับการกระจายของข้อมูล', 'PhET', phet('center-and-variability')]],
 3: [['สรุปค่าวัดการกระจาย', 'TUENONG', yt('m1n0c4TRs88')], ['ส่วนเบี่ยงเบนควอร์ไทล์', 'Napat Paenoi', yt('2XtT8WlU9tU')], ['การกระจายกับค่ากลางของข้อมูล', IPST, yt('foJD-SNT2zc')]],
 4: [['ค่ามาตรฐาน', 'ว้าว คณิต มันโคตรง่าย', yt('6MjsC6LaXFI')], ['สรุปการแจกแจงปกติ', 'TUENONG', yt('nbhWoY6psag')], ['ความน่าจะเป็นจากเส้นโค้งปกติ', IPST, yt('aIEFs7k8jHY')]],
 5: [['ประพจน์', IPST, yt('TGFM0pV7WTo')], ['ตัวเชื่อม "และ" "หรือ" และนิเสธ', IPST, yt('E4FvvhHfT4U')], ['ตารางค่าความจริง', IPST, yt('gwWqcouqI1Q')]],
 6: [['สัจนิรันดร์', 'TUENONG', yt('7oQiCvtnwY0')], ['ตรวจสัจนิรันดร์ด้วยวิธีหาข้อขัดแย้ง', IPST, yt('BXLmgaHXKvQ')], ['ประพจน์ที่สมมูลกัน', 'ครูนก ติวฟรีออนไลน์', yt('q6LSPkKHJk4')]],
 7: [['การอ้างเหตุผล', IPST, yt('wFcq_v2sblg')], ['ประโยคเปิดและตัวบ่งปริมาณ', IPST, yt('s2qQ7QT63kE')], ['ค่าความจริงของประโยคที่มีตัวบ่งปริมาณ', 'TUENONG', yt('aAtcJdCn_lQ')]],
 8: [['กำหนดการเชิงเส้นโดยวิธีกราฟ', 'chaikaew mathstat', yt('MeSS9ajoFVY')], ['ตัวอย่างกำหนดการเชิงเส้น', 'krittika li.', yt('uhVJp1N7DEc')], ['เครื่องวาดกราฟอสมการ', 'GeoGebra', 'https://www.geogebra.org/graphing?lang=th']]
},

/* วิทยาศาสตร์งานอาชีพธุรกิจและบริการ ปวส. */
'30000-1301': {
 1: [['วงจรไฟฟ้าแบบขนาน', IPST, yt('iKE8PComPWY')], ['การใช้พลังงานไฟฟ้า', IPST, yt('J9gfZme2Og4')], ['ใช้ไฟฟ้าในบ้านอย่างปลอดภัย', 'กฟภ.', yt('gVpXXdJVbn0')], ['อ่านมิเตอร์และคิดค่าไฟ', 'ห้องช่าง 3 มิติ', 'chang/elec/#bill'], ['ตู้คอนซูเมอร์ยูนิต', 'ห้องช่าง 3 มิติ', 'chang/elec/#consumer']],
 2: [['ปฏิกิริยาเคมีและสมการเคมี', IPST, yt('tIM96bICE64')], ['การดุลสมการเคมี', IPST, yt('DHlL6o4sq-E')], ['ปัจจัยที่มีผลต่ออัตราการเกิดปฏิกิริยา', 'สสวท. สาขาเคมี', yt('kgdpC2GjQt4')], ['ฝึกดุลสมการเคมี', 'PhET', phet('balancing-chemical-equations')]],
 3: [['พอลิเมอร์และมอนอเมอร์', IPST, yt('d30heQIIH74')], ['โครงสร้างและสมบัติของพอลิเมอร์', IPST, yt('oP_Gq4bNPsw')], ['ประเภทของพลาสติก', 'Indorama Ventures', yt('raCu_VmoPIo')], ['ความปลอดภัยของผลิตภัณฑ์', 'อย.', 'https://www.fda.moph.go.th/']],
 4: [['พลังงานทดแทน', IPST, yt('NUSI7F3IKgo')], ['H-FAME ไบโอดีเซลสำหรับการขนส่ง', 'สวทช.', yt('lzjaRkj2BaE')], ['รถบัสเอทานอล ED95', 'มจธ.', yt('v__8mNzv-Ec')], ['เครื่องยนต์ดีเซล', 'ห้องช่าง 3 มิติ', 'chang/auto/#diesel']],
 5: [['การอนุรักษ์พลังงาน', 'กฟผ.', yt('8H8jT2R9cE0')], ['ของเสียอันตรายจากบ้านเรือน', 'กรมควบคุมมลพิษ', yt('39LjVFCMbkc')], ['การแก้ปัญหาขยะจากพอลิเมอร์', IPST, yt('Lh_0AmGNe7I')], ['ข้อมูลขยะและมลพิษ', 'กรมควบคุมมลพิษ', 'https://www.pcd.go.th/']],
 6: [['บรรจุภัณฑ์กับเทคโนโลยีการพิมพ์', 'มสธ.', yt('HpML4HJ91Nc')], ['บรรจุภัณฑ์รักษ์โลก', 'TNN Tech', yt('gRMN5pQFKuw')], ['ฉลากคาร์บอน', 'องค์การบริหารจัดการก๊าซเรือนกระจก', 'https://www.tgo.or.th/']]
},

/* การวิจัยเบื้องต้นเพื่องานอาชีพ ปวส. */
'30000-1315': {
 1: [['วิจัยคืออะไร', 'รศ.ดร.ณัฐกริช เปาอินทร์', yt('7JO0MlCtF0E')], ['ความรู้เบื้องต้นเกี่ยวกับการวิจัย', 'Thailand Education', yt('36dBNnVa1Jg')], ['สำนักงานการวิจัยแห่งชาติ', 'วช.', 'https://www.nrct.go.th/']],
 2: [['การกำหนดปัญหาการวิจัย', 'Thailand Education', yt('OrTiV3wa9vw')], ['เลือกหัวข้อและวัตถุประสงค์', 'ดร.สุภาวดี ชอบเสร็จ', yt('RNGtfADv5oM')], ['ค้นวิจัยเล่มเต็มใน ThaiLIS', 'Mbuisc Channel', yt('9fmUrfMn04Q')], ['คลังวิทยานิพนธ์และงานวิจัยไทย', 'ThaiLIS', 'https://discoverytool.thailis.or.th/']],
 3: [['ประเภทของการวิจัย', 'ผศ.ดร.วราพร', yt('kYG0ozHTyvo')], ['บทที่ 3 ระเบียบวิธีวิจัยมีอะไรบ้าง', 'คลินิกผู้นำ', yt('dFvYHsDeN0A')]],
 4: [['สมมติฐาน', 'Thailand Education', yt('jx_tSHIgLjA')], ['การตั้งสมมติฐาน', 'โรงเรียนทวีธาภิเศก', yt('zkqJ4eZkdGI')]],
 5: [['ตัวแปรต้นและตัวแปรตาม', 'Migs Powintara', yt('N2gmEvxVseo')], ['ตัวแปรและมาตรวัดของตัวแปร', 'Pongdech Sarakarn', yt('hKzLbyLncto')]],
 6: [['ประชากรและการสุ่มตัวอย่าง', 'มสธ.', yt('rvnXb7cxeN4')], ['ประชากรและตัวอย่าง', 'อาจารย์พี มข.', yt('LK3ylyADuAw')]],
 7: [['เครื่องมือวิจัยมีอะไรบ้าง', 'คลินิกผู้นำ', yt('LrAGu67Y7bc')], ['การหาค่า IOC', 'Mbuisc Channel', yt('oWofy8SXZ7U')]],
 8: [['สร้างแบบสอบถามด้วย Google Forms', '9Expert', yt('59WEHIDucb4')], ['วิเคราะห์ข้อมูลจาก Google Forms', 'กตินสร E-learning', yt('nCUHXhjSimo')]],
 9: [['การเขียนเค้าโครงวิจัย 3 บท', 'ครูปอย', yt('GrTVUfEvPyA')], ['การเขียนโครงร่างงานวิจัย', 'ดร.รชต', yt('OpehSzhaMPw')]],
 10: [['สรุปผลแบบสอบถามด้วย Excel', 'รูนเมืองตรัง', yt('K1ZcI-2GGds')], ['หาค่าเฉลี่ยใน Excel', 'Pitchy Maneechay', yt('LI47qAHUDZc')], ['ส่วนเบี่ยงเบนมาตรฐาน', 'SmartMathPro', yt('aT8IFCohFus')]],
 11: [['รู้จัก 5 บทหลักของการวิจัย', 'Migs Powintara', yt('cjiYtoXv2FM')], ['เขียนบรรณานุกรมแบบ APA 7', 'หอสมุด มรภ.เชียงใหม่', yt('Vf9AG0VMw-4')], ['ใช้ฐานข้อมูลวารสาร ThaiJO', 'หอสมุด มรภ.เชียงใหม่', yt('IIIR_xQcKeM')]]
}
};

/* หน้า "แหล่งเรียนรู้": เว็บไซต์ที่ใช้ได้หลายวิชา */
window.SITES = [
 ['คลังสื่อการเรียนการสอน', [
  ['DLTV', 'มูลนิธิการศึกษาทางไกลผ่านดาวเทียม', 'https://dltv.ac.th/DLTV4'],
  ['OBEC Content Center', 'คลังสื่อการเรียนรู้ สพฐ.', 'https://contentcenter.obec.go.th/'],
  ['Thai MOOC', 'บทเรียนออนไลน์จากมหาวิทยาลัยไทย', 'https://thaimooc.ac.th/'],
  ['รวมใบงาน ใบความรู้ สื่อการสอน', 'kruachieve.com', 'https://www.kruachieve.com/']]],
 ['คณิตศาสตร์และวิทยาศาสตร์', [
  ['Project 14', 'คลิปสอนคณิต วิทย์ ทุกระดับชั้น ของ สสวท.', 'https://proj14.ipst.ac.th/'],
  ['SciMath', 'คลังความรู้วิทยาศาสตร์และคณิตศาสตร์ สสวท.', 'https://www.scimath.org/'],
  ['PhET', 'การทดลองจำลอง ลากและปรับค่าได้ มีภาษาไทย', 'https://phet.colorado.edu/th/'],
  ['GeoGebra', 'เครื่องวาดกราฟและเรขาคณิต', 'https://www.geogebra.org/graphing?lang=th'],
  ['Desmos', 'เครื่องคิดเลขกราฟ', 'https://www.desmos.com/calculator?lang=th'],
  ['สำนักงานสถิติแห่งชาติ', 'ข้อมูลจริงของประเทศไทย ใช้ทำงานสถิติได้', 'https://www.nso.go.th/']]],
 ['พลังงานและสิ่งแวดล้อม', [
  ['กฟผ.', 'การผลิตไฟฟ้าและพลังงานหมุนเวียน', 'https://www.egat.co.th/home/'],
  ['สำนักงานนโยบายและแผนพลังงาน', 'ข้อมูลพลังงานของประเทศ', 'https://www.eppo.go.th/'],
  ['กรมควบคุมมลพิษ', 'ขยะ น้ำเสีย อากาศ', 'https://www.pcd.go.th/'],
  ['สวทช.', 'ข่าวและงานวิจัยด้านวิทยาศาสตร์', 'https://www.nstda.or.th/']]],
 ['ธุรกิจและการเงิน', [
  ['กรมพัฒนาธุรกิจการค้า', 'จดทะเบียนธุรกิจและบทเรียนออนไลน์', 'https://dbdacademy.dbd.go.th/'],
  ['SET Investnow', 'ความรู้การเงินจากตลาดหลักทรัพย์ฯ', 'https://www.setinvestnow.com/th/home'],
  ['ธนาคารแห่งประเทศไทย', 'เงิน ดอกเบี้ย และภัยการเงิน', 'https://www.bot.or.th/th/home.html'],
  ['สสว.', 'บริการสำหรับธุรกิจขนาดเล็ก', 'https://www.sme.go.th/']]],
 ['การวิจัย', [
  ['ThaiLIS', 'วิทยานิพนธ์และงานวิจัยฉบับเต็ม', 'https://discoverytool.thailis.or.th/'],
  ['สำนักงานการวิจัยแห่งชาติ', 'วช.', 'https://www.nrct.go.th/'],
  ['ศูนย์ดัชนีการอ้างอิงวารสารไทย', 'ตรวจว่าวารสารอยู่ในฐาน TCI หรือไม่', 'https://tci-thailand.org/'],
  ['APA Style', 'หลักการเขียนอ้างอิง (ภาษาอังกฤษ)', 'https://apastyle.apa.org/']]]
];
