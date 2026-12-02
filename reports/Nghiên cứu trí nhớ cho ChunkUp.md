# Giữ lõi FSRS, sửa cách chấm và thưởng

*Báo cáo tổng hợp nghiên cứu cho dự án ChunkUp, ngày 2026-12-02. Tổng hợp từ 5 bộ ghi chú nghiên cứu trong `research_notes/Nghiên cứu trí nhớ cho ChunkUp/`.*

## Tóm tắt ngắn

**Phần lõi của ChunkUp đã đi đúng hướng khoa học.** FSRS lập lịch theo từng cụm, thang kỹ năng dựa trên việc tự nhớ lại (chứ không đọc lại), giãn cách theo ngày, mốc ngày học 4:00 sáng, phản hồi đáp án đúng ngay lập tức và 2 ngày nghỉ phép mỗi tháng đều khớp với bằng chứng từ mức vừa đến mạnh. Rủi ro lớn nhất không nằm ở công thức lập lịch. Nó nằm ở **chất lượng điểm chấm đưa vào FSRS**. Có bốn chỗ có thể làm điểm sai lệch một cách có hệ thống. Thứ nhất, XP cho Easy nhiều hơn Again nên tạo động cơ chấm dễ cho mình. Thứ hai, luật "nhanh thì Easy" dựa trên một tín hiệu mà dữ liệu Anki cho thấy chỉ đúng thứ tự ở khoảng **39,8% người dùng**. Thứ ba, vòng lặp "sai thì quay lại đến khi đúng" không có giới hạn. Thứ tư, nút "Thực ra mình đúng" không bị ràng buộc. Vì vậy, các thay đổi ưu tiên cao là: XP phẳng theo lượt, siết luật Easy và Hard theo thời gian, giới hạn 3 lần sai mỗi thẻ mỗi ngày, và đổi liệu trình chữa cụm cứng đầu sang "chẩn đoán rồi chữa đúng nguyên nhân". Về nhắc nhở, bằng chứng chỉ ủng hộ 1 lời nhắc chính cộng 1 lời nhắc cứu, không ủng hộ 3 "giờ vàng" mỗi ngày. Mức bằng chứng không đều giữa các phần. Giãn cách và luyện nhớ lại có bằng chứng mạnh (nhiều phân tích tổng hợp). Các con số cụ thể như r = 0,85/0,90 chỉ dựa trên mô phỏng, chưa có thí nghiệm trên người. Việc chấm theo thời gian chỉ dựa trên phân tích cộng đồng. Rất ít nghiên cứu làm riêng trên **cụm nhiều từ** cho người Việt, và phần lớn nguồn chỉ đọc được bản tóm tắt.

> **Cách đọc con số cỡ hiệu ứng (g, d):** theo quy ước thường dùng, khoảng 0,2 là nhỏ, 0,5 là vừa, 0,8 trở lên là lớn. Số âm nghĩa là cách đó *kém hơn* cách so sánh.
>
> **Mức bằng chứng:** **mạnh** = phân tích tổng hợp hoặc nhiều thí nghiệm có đối chứng cùng kết quả; **vừa** = một vài thí nghiệm có đối chứng, hoặc dữ liệu quan sát rất lớn; **yếu** = một nghiên cứu nhỏ, mô phỏng, phân tích cộng đồng, số liệu của công ty, hoặc suy luận.

---

## Trả lời 11 câu hỏi

### Câu 1. Tự gõ ra từ trí nhớ tốt hơn chọn đáp án: giữ thang kỹ năng, coi produce là đích

**Kết luận.** Tự kiểm tra trí nhớ tốt hơn đọc lại. Ba phân tích tổng hợp cho cỡ hiệu ứng khoảng **g ≈ 0,50** ([Rowland 2014](https://pubmed.ncbi.nlm.nih.gov/25150680/)), **g ≈ 0,70** ([Adesope và cộng sự 2017](https://rex.libraries.wsu.edu/esploro/outputs/journalArticle/Rethinking-the-Use-of-Tests-A/99900601154801842)) và **g ≈ 0,50** trên 48.478 học sinh trong lớp học ([Yang và cộng sự 2021](https://scholars.hkbu.edu.hk/en/publications/testing-quizzing-boosts-classroom-learning-a-systematic-and-meta-/)). Theo tóm tắt của Rowland, các bài **tự nhớ lại** (gõ, điền) có lợi hơn bài **nhận diện** (trắc nghiệm). Các nguồn trích dẫn lại đưa ra những con số không khớp nhau: nhớ lại có gợi ý khoảng 0,61–0,72, còn trắc nghiệm khoảng 0,36 ([Rowland, qua nguồn thứ cấp](https://www.researchgate.net/publication/264988491_The_Effect_of_Testing_Versus_Restudy_on_Retention_A_Meta-Analytic_Review_of_the_Testing_Effect)). Với từ vựng ngoại ngữ, dạng nhớ lại xây được kiến thức *viết ra đúng dạng*, còn trắc nghiệm thì không ([Nakata 2016](https://www.degruyterbrill.com/document/doi/10.1515/iral-2015-0022/html?lang=en)). Tự nói ra từ trí nhớ cũng hơn việc nhắc lại theo người bản ngữ ([Kang, Gollan & Pashler 2013](https://ibl.kb.nl/article/00000000222180/20/6/11/lang/uk)).

**Chưa có nghiên cứu nào thử trực tiếp một lộ trình bậc thang nhận diện → điền → tự viết.** Thang của ChunkUp vẫn hợp lý vì một lý do khác: nó giữ tỉ lệ nhớ đúng ở mức "khó mà vẫn làm được". Khi không có phản hồi, nếu lần kiểm tra đầu chỉ đúng ≤ 50% thì lợi ích gần như bằng 0 (g ≈ 0,03). Nếu đúng > 75% thì g ≈ 0,56 (Rowland, số thứ cấp). Nhớ ra được một cách khó khăn có lợi hơn nhớ ra dễ dàng ([Pyc & Rawson 2009](https://core.ac.uk/download/357306317.pdf)). Ngay cả lần nhớ thất bại cũng có ích nếu được xem đáp án ngay sau đó ([Kornell, Hays & Bjork 2009](https://pubmed.ncbi.nlm.nih.gov/19586265/)). Tuy nhiên, đoán mò trước khi học chỉ giúp *nhận ra* từ, còn làm *giảm* khả năng nhớ lại cặp hình thức–nghĩa ([Seabrooke và cộng sự 2019](https://research-information.bris.ac.uk/ws/files/170233459/Seabrooke_et_al_2018.pdf)).

Về trắc nghiệm, đáp án nhiễu có thể "cấy" nhầm vào trí nhớ, và càng nhiều đáp án nhiễu thì càng hại ([Roediger & Marsh 2005](https://pmc.ncbi.nlm.nih.gov/articles/PMC4094137)). Phản hồi đúng sau đó xoá phần lớn tác hại này ([Butler & Roediger 2008](https://pubmed.ncbi.nlm.nih.gov/18491500/)). Riêng với collocation, bài nối động từ với danh từ khiến người học **thay câu đúng ban đầu bằng đáp án nhiễu** ([Boers và cộng sự 2014](https://ir.lib.uwo.ca/edupub/92)).

**Mức bằng chứng:** **mạnh** cho "kiểm tra hơn đọc lại" và "nhớ lại hơn nhận diện"; **vừa** cho "dạng tự viết xây kiến thức tự viết"; **yếu** cho các ngưỡng mở khoá 3/10/21 ngày (chưa có nghiên cứu nào).

**Đề xuất cho ChunkUp.**
- Giữ nguyên thang kỹ năng và các ngưỡng hiện tại. Coi `produce` là kỹ năng đích, `recognize` chỉ là bước khởi động rẻ.
- Ghi tỉ lệ đúng theo từng kỹ năng ở vài lần ôn đầu:
  - Nếu `produce` đúng dưới khoảng 60–65% thì mở khoá đang quá sớm.
  - Nếu `cloze` lần đầu đúng trên 90% thì mở khoá đang quá muộn.
  - Nếu `produce` đúng ổn định từ 70% trở lên, có thể cân nhắc hạ ngưỡng mở `produce` từ S(cloze) ≥ 10 xuống khoảng 7 ngày. Việc này phải được chủ dự án duyệt.
- Trắc nghiệm `recognize`:
  - Giữ 4 lựa chọn.
  - Lấy đáp án nhiễu từ *nghĩa khác* cùng chủ đề, nhưng tránh nghĩa gần đồng nghĩa.
  - Khi chọn sai, hiện thêm nghĩa của đáp án đã chọn ("bạn chọn X, X nghĩa là …"), để đáp án nhiễu được gắn đúng chủ của nó.
  - **Không bao giờ** dùng "lỗi hay gặp" hay collocation sai làm đáp án nhiễu.
- Ở `produce`: bắt buộc người học viết thử trước rồi mới hiện câu mẫu, sau đó mới nhại theo. Đây đã là thứ tự hiện tại.
- Không thêm kiểu "đoán nghĩa trước khi học" cho cụm mới.

### Câu 2. Giãn cách theo ngày là nền móng; còn r = 0,85/0,90 chỉ là điểm xuất phát

**Kết luận.** Học giãn cách tốt hơn học dồn. Phân tích tổng hợp gồm 839 phép đo trong 317 thí nghiệm cho thấy khoảng cách tối ưu tăng theo thời gian cần nhớ ([Cepeda và cộng sự 2006](https://pubmed.ncbi.nlm.nih.gov/16719566/)). Một nghiên cứu hơn 1.350 người cho thấy khoảng cách tối ưu bằng khoảng **20–40% thời gian cần nhớ nếu cần nhớ 1 tuần**, nhưng chỉ **5–10% nếu cần nhớ 1 năm** ([Cepeda và cộng sự 2008](https://pubmed.ncbi.nlm.nih.gov/19076480/)).

Với từ ngoại ngữ, học giãn cách cho kết quả sau 1 tuần là 26,62% so với 16,87% của học dồn. **Trong lúc học thì ngược lại**: nhóm giãn cách chỉ đúng 37,78%, còn nhóm học dồn đúng 70,32%. Người học cũng tự đoán sai rằng hai cách hiệu quả như nhau ([Nakata & Suzuki 2019](https://www.cambridge.org/core/services/aop-cambridge-core/content/view/F58BA8D70385603B9C42E408BFCB8A10/S0272263118000219a.pdf/effects-of-massing-and-spacing-on-the-learning-of-semantically-related-and-unrelated-words.pdf)).

Lịch "giãn dần" không hơn lịch đều một cách có ý nghĩa thống kê. Nó chỉ có lợi hơn khi số lần ôn tăng lên ([Latimier, Peyre & Ramus 2021](https://link.springer.com/10.1007/s10648-020-09572-8)). Lịch đều giữ được độ nhớ cao hơn *trong suốt* giai đoạn luyện ([Kang và cộng sự 2014](https://home.cs.colorado.edu/~mozer/Research/Selected%20Publications/reprints/KangLindseyMozerPashler2014.pdf)). Lịch cá nhân hoá bằng mô hình trí nhớ giúp học sinh học tiếng Tây Ban Nha nhớ hơn **16,5%** so với học dồn và hơn **10%** so với lịch giãn cách chung cho mọi người ([Lindsey và cộng sự 2014](https://home.cs.colorado.edu/~mozer/Research/Selected%20Publications/reprints/LindseyShroyerPashlerMozer2014Published.pdf)). Đây là bằng chứng gần nhất ủng hộ việc dùng FSRS thay cho một bậc thang khoảng cách cố định.

Về độ nhớ mong muốn r:
- Đường "khối lượng ôn theo r" có một điểm thấp nhất, nhưng điều này chỉ đến từ **mô phỏng** ([FSRS wiki](https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-optimal-retention)).
- Chưa có thí nghiệm nào trên người so sánh r = 0,80/0,85/0,90/0,95.
- Một phân tích cộng đồng cho rằng mô phỏng CMRR thiên về chọn r thấp ([diễn đàn AnkiWeb](https://forums.ankiweb.net/t/fixing-low-optimal-retention-bias/68506.md)).

Về độ chính xác dự đoán, bộ benchmark 2026 cho thấy FSRS-7 hơn FSRS-6 một chút với các lần ôn cách ngày (log loss 0,3401 so với 0,3460). Với **ôn trong cùng ngày** thì FSRS-7 hơn rõ rệt (0,3206 so với 0,3842) ([srs-benchmark](https://github.com/open-spaced-repetition/srs-benchmark)). Nghĩa là các bước học 1m/10m đang được lập lịch bởi phần yếu nhất của FSRS-6.

Về mốc "nhớ như in": hiện tượng "kho nhớ vĩnh viễn" (permastore) có thật, nhưng chỉ xuất hiện ở người đã học **nhiều và lâu**. Người chỉ học một khoá thường quên gần hết ([Bahrick 1984](https://pubmed.ncbi.nlm.nih.gov/6242406/); [tổng quan của Conway](https://users.cs.northwestern.edu/~paritosh/papers/KIP/ConwayLongTermRetention.pdf)). Bahrick nói về cả một khối kiến thức, không phải một thẻ đơn lẻ có S ≥ 365.

**Mức bằng chứng:** **mạnh** cho giãn cách và "khoảng cách tối ưu tăng theo thời gian cần nhớ"; **vừa** cho lập lịch cá nhân hoá và cho benchmark FSRS; **yếu** cho giá trị r cụ thể và cho ngưỡng "nhớ như in".

**Đề xuất cho ChunkUp.**
- Giữ FSRS-6 với r = 0,85/0,85/0,90 và khoảng tối đa 3650 ngày. Không thêm một bậc thang giãn dần tự chế.
- Sau khoảng 1.000 lượt ôn mỗi kỹ năng:
  - Fit tham số cá nhân, rồi chạy `npm run sim` với r ∈ {0,80; 0,83; 0,85; 0,88; 0,90; 0,93}, dùng số giây/lượt thật của từng kỹ năng.
  - Chọn r có chi phí thấp nhất, rồi **nâng thêm khoảng 0,02–0,03** để bù thiên lệch chọn r thấp.
  - Giữ r trong khoảng 0,80–0,93.
- Hạn chế bước học trong ngày. Tiếp tục kế hoạch so FSRS-6 với FSRS-7 trên log của chính người dùng (docs/03 mục 1.5).
- Mốc "nhớ như in":
  - Giữ làm cột mốc trên giao diện.
  - Thay vì nghỉ hẳn rồi kiểm tra lại đúng một lần, chuyển cụm sang **chế độ duy trì với r = 0,80 và lập lịch vô thời hạn**. Theo bảng docs/03, khoảng ôn lúc đó ≈ 3,3 × S.
  - Chi phí chỉ khoảng 1 lượt ôn sau mỗi 3+ năm cho mỗi cụm. Đổi lại, tránh được việc cụm ít gặp ngoài đời bị quên âm thầm.
- Điều tiết cụm mới: tính tải dự báo F theo **7 ngày tới** thay vì chỉ hôm nay, và ghi rõ "10 mới/ngày" là 10 *cụm* hay 10 *thẻ*. Đây là suy luận kỹ thuật, không có nghiên cứu.

### Câu 3. Học lại nhiều phiên: đúng 1 lần mỗi ngày là đủ, nhưng phải chặn vòng lặp sai

**Kết luận.** Học lại nhiều phiên (successive relearning) nghĩa là trong mỗi phiên, luyện nhớ có phản hồi cho đến khi nhớ đúng, rồi lặp lại qua nhiều phiên cách xa nhau. Cách này tạo lợi ích lớn và bền. Học lại đến mức thành thạo nâng điểm thi từ **72% lên 84%** (d ≈ 0,65) ([Rawson, Dunlosky & Sciartelli 2013](https://link.springer.com/article/10.1007/s10648-013-9240-4)).

Đòi nhớ đúng 3 lần trong phiên đầu có lợi lúc đầu, nhưng **lợi thế đó biến mất sau 3 phiên học lại** ([Vaughn, Dunlosky & Rawson 2016](https://link.springer.com/article/10.3758/s13421-016-0606-y); [Rawson & Dunlosky 2022](https://journals.sagepub.com/doi/full/10.1177/09637214221100484)). Nâng mức tiêu chí trong phiên cho lợi ích giảm dần ([Rawson & Dunlosky 2011](https://www.kent.edu/psychology/comprehension-memory-lab/rawsons-comprehension-memory-lab-publications)). Thời gian để đạt tiêu chí giảm từ gần 5 phút mỗi khái niệm xuống dưới 2 phút ở phiên học lại đầu tiên (Rawson & Dunlosky 2022). Học quá mức trong một phiên chỉ có lợi ngắn hạn, và lợi ích đó giảm mạnh sau 4 tuần ([Rohrer và cộng sự 2005](https://digitalcommons.usf.edu/psy_facpub/1772/)).

Theo chiều ngược lại, luyện nhớ có "liều lượng": chỉ 2 vòng nhớ lại thì chưa hơn đọc lại ([Qu và cộng sự 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC10839596); [Miyatsu & McDaniel 2019](https://link.springer.com/10.3758/s13421-019-00936-2)). Hai ghi chú nghiên cứu **căng nhau** ở điểm này. Một bên muốn thẻ sai phải đúng ít nhất 1 lần trước khi rời phiên. Bên kia muốn giới hạn số lần sai để giữ ngân sách 30 phút. **Chưa có nghiên cứu nào** về việc đặt giới hạn số lần sai.

**Mức bằng chứng:** **vừa–mạnh** cho "tiêu chí 1 lần đúng mỗi phiên, lặp qua 3–4 phiên"; **vừa** cho "học quá mức là phí"; **yếu** cho con số giới hạn và cho khoảng chèn tăng dần.

**Đề xuất cho ChunkUp.**
- Giữ tiêu chí "đúng 1 lần mỗi ngày rồi thôi". Không bao giờ hỏi lại thẻ đã đúng trong ngày, trừ ở chế độ "luyện thêm", và khi đó không ghi điểm cho FSRS.
- **Giới hạn 3 lần sai cho mỗi thẻ mỗi ngày.**
  - Lần sai thứ 3: hiện đầy đủ đáp án, âm thanh và một câu ví dụ, cho người học xem một lần, không kiểm tra nữa, để FSRS xếp lại vào hôm sau.
  - Khoảng chèn tăng dần: lần 1 sau 3–5 thẻ, lần 2 sau 8–12 thẻ, lần 3 ở cuối phiên. Khoảng 3–5 thẻ (30–60 giây) có thể chỉ kiểm tra trí nhớ ngắn hạn.
- **Chỉ lần trả lời đầu tiên trong ngày được tính đầy đủ cho FSRS.** Các lần sai lặp lại không được đẩy độ khó D lên thêm. Cần kiểm tra cách ts-fsrs xử lý bước học lại 10m.
- Với `recognize`, cân nhắc bỏ bước 1m nếu người học trả lời đúng ngay lần đầu.
- Trong thống kê, chỉ coi một cụm là "đã thuộc" sau ít nhất 3 lần nhớ đúng ở các ngày khác nhau.

### Câu 4. Phản hồi bằng đáp án đúng có lợi rõ, nhưng các nguồn bất đồng về độ lớn

**Kết luận.** Hai phân tích tổng hợp **không thống nhất** về độ lớn lợi ích của phản hồi. Rowland cho thấy kiểm tra có phản hồi đạt g = 0,73, không phản hồi chỉ 0,39 (số thứ cấp, chưa đối chiếu bảng gốc) ([Rowland 2014](https://www.researchgate.net/publication/264988491_The_Effect_of_Testing_Versus_Restudy_on_Retention_A_Meta-Analytic_Review_of_the_Testing_Effect)). Adesope thì thấy lợi thế nhỉnh hơn nhưng **không có ý nghĩa thống kê** ([tóm tắt TIE](https://www.tieonline.com/article/2232/default.cfm)). Cả hai đều cho rằng phản hồi không gây hại.

Phản hồi sau trắc nghiệm, dù đưa ngay hay đưa muộn, đều tăng câu trả lời đúng về sau và giảm việc nhớ nhầm đáp án nhiễu ([Butler & Roediger 2008](https://pubmed.ncbi.nlm.nih.gov/18491500/)). Phản hồi làm **tăng gấp đôi** khả năng giữ lại những câu trả lời đúng mà người học không chắc chắn ([Butler, Karpicke & Roediger 2008](https://pcllab.github.io/downloads/2008/2008_Butler_Karpicke_Roediger_JEPLMC.pdf)). Trong phòng thí nghiệm, phản hồi muộn từng cho kết quả tốt hơn phản hồi ngay ([Butler, Karpicke & Roediger 2007](https://pcllab.github.io/downloads/2007/2007_Butler_Karpicke_Roediger_JEPA.pdf)). Phản hồi ngay vẫn hiệu quả và thực tế hơn cho một app.

Lỗi sai mà người học rất tự tin lại được sửa tốt nhất (hiệu ứng "siêu sửa", hypercorrection) ([Butterfield & Metcalfe 2001](https://pmc.ncbi.nlm.nih.gov/articles/PMC3079415)). Nhưng các lỗi này dễ quay lại sau một thời gian ([Butler, Fazio & Marsh 2011](https://pubmed.ncbi.nlm.nih.gov/21989771/)). Ví dụ điển hình là lỗi chuyển từ tiếng Việt như "discuss about".

Về tự chấm: người học thường tự tin quá mức và dừng ôn sớm ([Dunlosky & Rawson 2012](https://link.springer.com/article/10.1007%2Fs11409-016-9159-5)). Khi được xem đáp án đầy đủ ngay lúc tự chấm, tỉ lệ tự tin quá mức giảm từ khoảng 55% xuống 25%. Con số này chưa xác định được nguồn gốc chính xác ([Van Loon và cộng sự 2017](https://boris.unibe.ch/101010/8/Van%20Loon%20et%20al.%2C%202017%20JECP.pdf)).

**Mức bằng chứng:** **mạnh** cho "phản hồi kèm đáp án đúng sau trắc nghiệm" và cho hiệu ứng siêu sửa; **vừa** cho độ lớn (hai nguồn bất đồng) và cho lợi ích với câu đúng nhưng không chắc; **yếu** cho "phản hồi muộn tốt hơn" trong bối cảnh app.

**Đề xuất cho ChunkUp.**
- Giữ phản hồi ngay bằng đáp án đúng kèm câu đầy đủ. Giữ việc hiện câu đầy đủ sau **mọi** câu trả lời, kể cả câu đúng (docs/07 đã làm vậy).
- Với câu sai ở `cloze`/`produce`:
  - Hiện phần khác nhau giữa câu của người học và câu mẫu, tô rõ các từ cố định của cụm.
  - Yêu cầu gõ lại câu đúng một lần. Đây là suy luận, chưa được thử trực tiếp.
- Nếu cùng một lỗi lặp lại (ví dụ "discuss about"), gắn cờ "lỗi hoá thạch" và cho kiểm tra lại sau 1–2 ngày (suy luận).
- Nút "Mình đoán mò":
  - Giữ, và ánh xạ thành Hard.
  - Với trắc nghiệm, ánh xạ thành Again, vì đoán mò đã có 25% cơ hội trúng.
- Nút "Thực ra mình đúng":
  - Chỉ cho dùng khi câu trả lời cách đáp án một khoảng sửa nhỏ, hoặc nằm trong danh sách biến thể được chấp nhận.
  - Luôn hiện đáp án đứng cạnh câu trả lời khi sửa.
  - Chấm Good, không chấm Easy.
  - Định kỳ so sánh: nếu thẻ được sửa điểm quên nhiều hơn hẳn thẻ máy chấm đúng thì siết luật lại.

### Câu 5. Độ khó có ích: giãn cách thì chắc, trộn xen kẽ thì không, câu ví dụ nên "neo" trước rồi mới xoay

**Kết luận.** Bjork định nghĩa "độ khó có ích" (desirable difficulties) là những thử thách kích hoạt quá trình ghi nhớ. Ông nhấn mạnh rằng **nhiều độ khó là không có ích**, và mức độ khó quan trọng ([Bjork & Bjork 2011](https://bjorklab.psych.ucla.edu/wp-content/uploads/sites/13/2016/04/EBjork_RBjork_2011.pdf)). Tình hình bằng chứng cho từng loại:

- **Giãn cách** là loại chắc chắn nhất (xem Câu 2).
- **Tự tạo ra** (generation) có hiệu ứng trung bình d = 0,40 trên 86 nghiên cứu ([Bertsch và cộng sự 2007](https://pubmed.ncbi.nlm.nih.gov/17645161/)).
- **Trộn xen kẽ** (interleaving):
  - Hiệu ứng chung là g = 0,42, nhưng **với tài liệu từ vựng thì g = −0,39**, tức học theo khối còn tốt hơn ([Brunmair & Richter 2019](https://www.psychologie.uni-wuerzburg.de/fileadmin/06020400/2019/Brunmair_Richter_in_press__2019_META-ANALYSIS_OF_INTERLEAVED_LEARNING.pdf)). Chỉ có 13 phép đo cho từ vựng, nên con số âm này chưa chắc.
  - Với ngữ pháp, trộn hai thì động từ có lợi khi rải qua nhiều phiên, nhưng không có lợi trong một phiên duy nhất ([Pan và cộng sự 2019](https://sc-pan.github.io/pdf/PTLOR_2019W.pdf)).
- **Học các từ cùng nhóm nghĩa** cùng lúc không làm giảm điểm tổng, nhưng **tăng lỗi nhầm trong nhóm**. Giãn cách giúp giảm loại lỗi này (Nakata & Suzuki 2019). Ngược lại, nhóm theo *tình huống* (ví dụ "đi nghỉ": pack, suitcase, beach) lại dễ học hơn ([Tinkham](https://ideals.illinois.edu/items/19069)).
- **Viết câu riêng** khi hình thức từ mới còn chưa vững có thể *làm hại* việc học hình thức đó ([Barcroft 2004](https://profiles.wustl.edu/en/publications/effects-of-sentence-writing-in-second-language-lexical-acquisitio/)). Nhưng phân tích tổng hợp về Giả thuyết Mức độ Tham gia lại cho thấy "đánh giá", tức tự quyết định từ hợp với ngữ cảnh nào, là yếu tố mạnh nhất ([Yanagisawa & Webb 2021](https://zendy.io/title/10.1111/lang.12444)). Hai kết quả này khớp nhau nếu chỉ cho viết câu **sau khi** người học đã nhớ được cụm.
- **Xoay câu ví dụ** cũng có **mâu thuẫn**:
  - Nhìn chung, ngữ cảnh đa dạng có lợi, d = 0,44 trên 20 nghiên cứu ([Chen, Miller & Ke 2026](https://www.polyu.edu.hk/lst/research/publications/journal-papers/2026/0619-the-effect-of-contextual-diversity/)).
  - Nhưng ở giai đoạn đầu, **một ngữ cảnh "neo" duy nhất** giúp nhớ nghĩa tốt hơn ([Hulme và cộng sự 2023](https://link.springer.com/10.3758/s13423-023-02316-z)).
  - Sự đa dạng giúp *áp dụng* nghĩa vào ngữ cảnh mới, nhưng không giúp học *hình thức* ([Joseph & Taylor](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10280660/)).

**Mức bằng chứng:** **mạnh** cho giãn cách; **vừa** cho tự tạo ra, cho đa dạng ngữ cảnh và cho rủi ro học cụm gần nghĩa cùng lúc; **yếu, thậm chí ngược chiều,** cho trộn xen kẽ với từ vựng; **yếu** cho thứ tự hàng đợi kiểu "thẻ sắp quên nhất lên trước" (chưa có nghiên cứu).

**Đề xuất cho ChunkUp.**
- Giữ luật "mỗi cụm 1 kỹ năng mỗi ngày" vì nó tạo giãn cách giữa các kỹ năng.
- Luật trộn xen kẽ:
  - Giữ việc hai thẻ liền nhau khác cụm và khác kỹ năng.
  - **Nới** luật tách chủ đề: cho phép một lô cụm mới cùng tình huống.
  - **Siết** việc tách cụm gần nghĩa, cùng động từ lõi hoặc giống hình thức: không học mới cùng ngày, không xếp liền nhau.
- Thứ tự hàng đợi: thay "R thấp nhất trước" thuần tuý bằng các khối trộn, và không quá 2 thẻ dự đoán sai liền nhau. Hiện một dòng nhắc rằng sai trong lúc ôn là bình thường và có ích.
- Câu ví dụ:
  - Mỗi cụm có **một câu neo**, dùng lúc dạy và ở 1–2 lần ôn đầu, hoặc đến khi nhớ đúng lần đầu ở một ngày sau.
  - Sau đó mới xoay vòng 3–5 câu ở các thể loại khác nhau.
  - Sau khi quên, quay về câu neo.
- Viết câu riêng (tầng 4):
  - Chỉ mở sau khi người học đã nhớ đúng ở một ngày sau, hoặc mở ngay nếu cụm không có từ mới.
  - Mỗi kiểu biến đổi câu dạy riêng trước, rồi mới trộn các kiểu ở những phiên sau.

### Câu 6. Cụm không tương đương tiếng Việt khó hơn: nên đánh dấu, và tô đậm có chủ đích

**Kết luận.**

*Dạy tường minh và số lần gặp.* Dạy collocation một cách tường minh có hiệu ứng lớn, **d = 1,415** trên 17 nghiên cứu ([Li & Lei 2024](https://doi.org/10.1515/iral-2021-0218)). Học ngẫu nhiên qua đọc thì chậm:
- Phải gặp khoảng **15 lần** mới có tiến bộ đáng kể ([Webb, Newton & Chang 2013](https://typeset.io/pdf/incidental-learning-of-collocation-j8ftnrt47c.pdf)).
- Học qua đọc cho khoảng 40–50% ở mức nhận ra, nhưng chỉ khoảng 10–11% ở mức nhớ lại, và gặp 4 hay 8 lần không khác nhau ([Pellicer-Sánchez 2017](https://journals.sagepub.com/doi/abs/10.1177/1362168815618428)).
- Ba câu ví dụ, tức khoảng 3 lần gặp, sẽ không tự tạo ra khả năng nhớ lại. Phần nhớ hình thức phải dựa vào luyện nhớ có giãn cách.

*Tần suất và giãn cách.* Tần suất trong kho ngữ liệu có tương quan vừa với hiểu biết collocation của người học, còn chỉ số MI thì không ([Durrant 2014](https://doi.org/10.1075/ijcl.19.4.01dur)). Học giãn cách giúp nhớ cả những collocation *khác* có cùng động từ lõi ([Yamagata, Nakata & Rogers 2022](https://research.birmingham.ac.uk/files/173411132/effects_of_distributed_practice_on_the_acquisition_of_verb_noun_collocations.pdf)).

*Cụm không tương đương tiếng Việt.* Cụm không dịch từng chữ sang tiếng mẹ đẻ được thì khó nhớ hơn, và cụm động từ + danh từ khó hơn cụm tính từ + danh từ ([Peters 2016](https://www.researchgate.net/publication/271841218_The_learning_burden_of_collocations_The_role_of_interlexical_and_intralexical_factors)). Kết quả này **đã được lặp lại với người Việt**: mức tương đương với tiếng Việt dự đoán có ý nghĩa mức tiến bộ ([Vu & Peters 2021](https://www.cambridge.org/core/journals/studies-in-second-language-acquisition/article/incidental-learning-of-collocations-from-meaningful-input/BD656985BF59AFE18FDE0C5467300DA9); [Vu & Peters 2023](https://onlinelibrary.wiley.com/doi/abs/10.1002/tesq.3111); [Vu, Noreillie & Peters](https://journals.sagepub.com/doi/10.1177/13621688221151048)). Trong bài luận của người Việt, dưới 10% collocation là lạ. Trong số đó, khoảng 40% chịu ảnh hưởng tiếng Việt, nổi bật là **lỗi giới từ** trong cụm động từ + danh từ. Cụm tương đương cũng vẫn bị sai ([Badger & Cao](https://www.degruyterbrill.com/document/doi/10.1515/applirev-2020-0035/html)).

*Tô đậm.* Tô đậm hoặc gạch chân giúp nhận ra và nhớ lại hình thức của cụm được tô ([Szudarski & Carter 2016](https://eprints.nottingham.ac.uk/46871); [Boers và cộng sự 2017](https://www.researchgate.net/publication/301623737_Typographic_enhancement_of_multiword_units_in_second_language_text_Typographic_enhancement_of_multiword_units_in_second_language_text)). Với người Việt, đọc kèm gạch chân giúp học nhiều collocation hơn chỉ đọc kèm nghe (Vu & Peters 2023). Cái giá là người đọc **nhớ ít hơn phần chữ không được tô** ([Choi 2017](https://journals.sagepub.com/doi/10.1177/1362168816653271)).

**Mức bằng chứng:**
- Dạy tường minh: **mạnh** (nhưng chỉ 17 nghiên cứu).
- Cụm không tương đương khó hơn: **mạnh**, và **vừa** với người Việt nói riêng.
- Tô đậm giúp nhớ cụm được tô: **vừa–mạnh**.
- Cho cụm không tương đương thêm lượt ôn có giúp thu hẹp khoảng cách hay không: **yếu**, chưa có nghiên cứu thử.

**Đề xuất cho ChunkUp.**
- Thêm trường `congruency` cho mỗi cụm, với ba giá trị: tương đương / một phần / không tương đương. Dùng trường này để:
  - Hiện một ghi chú đối chiếu ngắn, ví dụ: tiếng Việt nói "chụp ảnh" nhưng tiếng Anh dùng *take* a photo.
  - Điền phần "lỗi hay gặp" chủ yếu bằng lỗi chuyển từ tiếng Việt, đặc biệt là giới từ.
- Có thể cho cụm không tương đương thêm một lần ôn sớm, nhưng đây là thay đổi ở docs/03, cần chủ dự án duyệt, và phải đo xem có hiệu quả không.
- Sắp thư viện theo tần suất, không theo MI. Không học mới cùng ngày các cụm chung động từ lõi (make a decision / make a mistake).
- Tô đậm:
  - Giữ tô đậm khi học.
  - Với khung câu, dùng hai kiểu: phần cố định tô đậm, chỗ trống gạch đứt, để người học cũng để ý đến chỗ trống.
  - Ở một số lượt ôn, làm mờ dần phần tô để người học quen nhận ra cụm trong văn bản thường.
  - Lỗi sai không bao giờ được tô giống câu đúng.

### Câu 7. Âm thanh giúp học dạng nói; nhại theo giúp phát âm, nhưng chưa có bằng chứng giúp nhớ cụm

**Kết luận.** Hình thức kiểm tra nên khớp với hình thức đã học: nhóm học có phụ đề làm tốt hơn khi nhận diện chữ viết, còn nhóm chỉ nghe làm tốt tương đương khi nhận diện bằng tai ([Sydorenko 2010](https://files.core.ac.uk/download/pdf/84321208.pdf)).

**Vừa đọc vừa nghe có hơn chỉ đọc không?** Các nghiên cứu **mâu thuẫn**. Một số nguồn nói có. Một nghiên cứu ở Tây Ban Nha thấy cách đọc không quan trọng ([IRAL 2023](https://www.degruyterbrill.com/document/doi/10.1515/iral-2023-0307/html)). Riêng với người Việt, vừa đọc vừa nghe *mà không gạch chân* lại học được ít collocation hơn (Vu & Peters 2023).

**Ngắt nhịp và tốc độ.**
- Cụm cố định thường nằm gọn trong một đơn vị ngữ điệu, nên ngắt ở ranh giới cụm là có cơ sở ngôn ngữ học ([Lin, PolyU](https://ira.lib.polyu.edu.hk/bitstream/10397/99882/1/Lin_Formulaic_Language_Speech.pdf)). Tuy vậy, chưa có thí nghiệm nào chứng minh *chèn* khoảng ngắt giúp nhớ cụm.
- Nói chậm giúp hiểu ngay lúc nghe ([Chang, bách khoa ELT](https://onlinelibrary.wiley.com/doi/abs/10.1002/9781118784235.eelt0576)). Nhưng nó không nhất thiết xây được khả năng nghe lâu dài ở tốc độ tự nhiên ([System 2025](https://www.sciencedirect.com/science/article/pii/S0346251X25002623)).

**Nhại theo (shadowing).**
- Có lợi cho độ dễ hiểu, độ trôi chảy và ngữ điệu, nhưng **chưa kết luận được với từng âm riêng lẻ** ([Whitworth & Rose 2025](https://www.tandfonline.com/doi/full/10.1080/29984475.2025.2546827)).
- Chỉ nhóm nhại theo *sau khi* đã hiểu nội dung mới tiến bộ về nghe ([Hamada 2014](https://jalt-publications.org/sites/default/files/pdf-article/38.1tlt_art1.pdf)).
- Nhại theo kèm văn bản tốt hơn nhại theo không có văn bản ([Hamada 2021](https://onlinelibrary.wiley.com/doi/abs/10.1111/ijal.12318)).
- Người học tiến bộ ở mọi chỉ số nói, trừ giọng lơ lớ ([Foote & McDonough 2017](https://www.benjamins.com/catalog/jslp.3.1.02foo)).
- **Không tìm thấy nghiên cứu nào** cho thấy nhại theo giúp *nhớ* từ vựng hay cụm từ. Nhại là bắt chước, không phải nhớ lại (Kang 2013).

**Mức bằng chứng:** **vừa** cho nghe hiểu và phát âm tổng thể nhờ nhại theo; **yếu hoặc mâu thuẫn** cho "vừa đọc vừa nghe hơn chỉ đọc"; **yếu** cho tác dụng của khoảng ngắt chèn vào; không có bằng chứng cho "nhại theo giúp nhớ cụm".

**Đề xuất cho ChunkUp.**
- Giữ tốc độ 0,85 (chỉ chậm nhẹ).
- Chỉ đặt dấu phẩy ở **biên ngoài** của cụm hoặc khung, không bao giờ đặt bên trong. Ví dụ, không ngắt giữa các chỗ trống của "It takes sb + time + to V". Nghe thử 10 cụm trước, theo quy tắc "mẫu nhỏ trước".
- Luôn kết thúc bằng bản đọc tự nhiên 1.0 có nối âm (thứ tự: tự nhiên → chậm → tự nhiên). Cho người học tự chỉnh tốc độ.
- Thứ tự nhại theo: nghe có chữ → đọc to có chữ → nhại từng cụm → nhại cả câu ở tốc độ 1.0.
- Chấm nhận dạng giọng nói:
  - Bắt buộc nhận đúng **mọi từ của cụm**, và hiện những từ bị nhận sót.
  - **Không** đưa điểm nhại vào FSRS như một lần nhớ lại.
  - Phát lại bản ghi âm của người học cạnh bản mẫu để tự so sánh.
- Giữ bài "nghe rồi điền" vì nó kiểm tra dạng nói, nhưng theo dõi tỉ lệ đúng riêng. Nếu thấp hơn hẳn bài điền có chữ, có thể coi đây là biến thể khó hơn và phạt nhẹ hơn khi sai (cần duyệt).
- Không bao giờ dùng giọng đọc để đọc dạng sai.

### Câu 8. Giấc ngủ quan trọng hơn giờ học: "giờ vàng" nên là mốc thói quen, không phải giờ tối ưu

**Kết luận.**

*Giấc ngủ.* Giấc ngủ sau khi học giúp ghi nhớ, với hiệu ứng vừa và ổn định ([Berres & Erdfelder 2021](https://madoc.bib.uni-mannheim.de/61150); [Rasch & Born 2013](https://pmc.ncbi.nlm.nih.gov/articles/3768102)). Các bằng chứng cụ thể:
- Từ mới chỉ bắt đầu "hoà vào" vốn từ sau khi người học đã ngủ ([Dumay & Gaskell 2007](https://eprints.whiterose.ac.uk/7437)).
- Một khoảng cách 12 giờ **có giấc ngủ ở giữa** cho kết quả lâu dài tương đương khoảng cách 24 giờ ([Bell và cộng sự 2014](https://www.yorku.ca/ncepeda/publications/BKSW2014.pdf)).
- Nhóm ngủ giữa hai lần học cần ít lượt học lại hơn và nhớ tốt hơn cả sau 6 tháng ([Mazza và cộng sự 2016](https://Www.Gwern.net/doc/psychology/spaced-repetition/2016-mazza.pdf)). Tuy nhiên mẫu nhỏ, và giờ học bị lẫn với yếu tố ngủ.
- Học buổi tối trước khi ngủ tốt hơn học buổi sáng rồi thức hơn 14 giờ. Nghiên cứu này làm trên học sinh trung học ([Gais, Lucas & Born 2006](https://pmc.ncbi.nlm.nih.gov/articles/PMC4568164)).

*Giờ học trong ngày.* Ở người lớn 18–45 tuổi, chỉ khoảng **45%** nghiên cứu tìm thấy hiệu ứng "học đúng giờ sinh học của mình" ([Chronobiology International 2025](https://tandfonline.com/doi/full/10.1080/07420528.2025.2490495)).

*Thông báo nhắc.* Mỗi thông báo chỉ tác động vài phần trăm:
- Duolingo tăng 0,5% người dùng hằng ngày và tăng 2,2% tỉ lệ quay lại ngày 1 ở người mới. Hiệu quả **giảm dần nếu lặp lại cùng một nội dung** ([Yancey & Settles 2020](https://research.Duolingo.com/papers/yancey.kdd20.pdf)).
- Một thử nghiệm cho thấy gửi tin tăng 3,9% khả năng dùng app trong 24 giờ sau ([Bidargaddi và cộng sự 2018](https://mhealth.jmir.org/2018/11/e10123)).
- **Không có bằng chứng** rằng ôn đúng *giờ* R chạm ngưỡng tốt hơn ôn vào lúc khác trong cùng ngày đến hạn. Câu ở docs/03 mục 1.2 ("ôn đúng giờ vàng hiệu quả hơn ôn sớm") đúng ở cấp *ngày* trong mô hình FSRS, nhưng không đúng ở cấp *giờ*.

**Mức bằng chứng:** **mạnh–vừa** cho "giấc ngủ giúp ghi nhớ"; **vừa** cho "khoảng cách có giấc ngủ ở giữa"; **yếu** cho "nên học cụm mới buổi tối" và cho giờ tối ưu theo nhịp sinh học; **vừa** cho "mỗi thông báo tác động nhỏ và giảm dần"; **yếu** cho số lần nhắc tối ưu mỗi ngày.

**Đề xuất cho ChunkUp.**
- Giữ mốc ngày học 4:00 và khoảng ôn tính theo ngày.
- Gợi ý nhẹ (không bắt buộc) học cụm mới ở phiên tối. Trong hàng đợi, ưu tiên **lần ôn đầu tiên ở ngày hôm sau** của các cụm vừa học hôm qua.
- Đổi "giờ vàng" thành:
  - **1 lời nhắc chính** ở giờ người dùng chọn hoặc giờ hay học nhất.
  - **1 lời nhắc cứu** buổi tối, chỉ khi cả ngày chưa học.
  - Tối đa 2 lời nhắc. Mức 3 chỉ bật khi người dùng tự chọn.
- Tắt nhắc khi đã ôn hết thẻ đến hạn, đã đạt mục tiêu, hoặc đang trong ngày nghỉ phép.
- Nội dung nhắc:
  - Xoay vòng 5–10 mẫu câu tiếng Việt, không lặp lại câu của hôm qua.
  - Ghi cụ thể khối lượng, ví dụ "12 cụm, ~4 phút".
- Ghi lại tỉ lệ lời nhắc dẫn đến một phiên học trong vòng 2 giờ. Sau 14 ngày, đề nghị bỏ khung giờ nào không hiệu quả.
- Nếu người dùng bỏ qua nhắc nhiều ngày liền thì giảm tần suất, không tăng.

### Câu 9. Thời gian trả lời là tín hiệu nhiễu: giữ luật "chậm thì Hard", siết chặt luật "nhanh thì Easy"

**Kết luận.** FSRS không dùng thời gian trả lời, chỉ dùng điểm và khoảng ôn ([diễn đàn AnkiWeb](https://forums.ankiweb.net/t/why-fsrs-doesnt-takes-into-account-the-amount-of-time-that-i-spend-reviewing-a-card-but-the-cmrr-does/62579)). Một phân tích khoảng 1,4 tỉ lượt ôn Anki cho thấy thứ tự thời gian Again > Hard > Good > Easy chỉ đúng ở **39,8% người dùng**. Thời gian còn bị nhiễu bởi gián đoạn và loại tài liệu. Chính tác giả phân tích **khuyên không nên tự chọn nút điểm theo thời gian** ([Expertium: Buttons](https://expertium.github.io/Buttons.html)).

Mặt khác, thời gian vẫn mang thông tin. Các mô hình mạng nơ-ron có dùng thời gian trả lời đứng đầu benchmark ([srs-benchmark](https://github.com/open-spaced-repetition/srs-benchmark)), dù chưa tách được phần lợi thế nào là nhờ thời gian. Hệ thống ARTS dùng thời gian và độ đúng để quyết định thẻ nào được hỏi lại *trong phiên*, không dùng để cho điểm mô hình dài hạn ([Mettler, Massey & Kellman](https://kellmanlab.psych.ucla.edu/files/mettler_massey_kellman_2011.pdf)). Lindsey và cộng sự đạt được lợi ích cá nhân hoá mà không cần thời gian trả lời ([Lindsey 2014](https://home.cs.colorado.edu/~mozer/Research/Selected%20Publications/reprints/LindseyShroyerPashlerMozer2014Published.pdf)).

**Hai chiều có rủi ro khác nhau.** "Chậm → Hard" an toàn hơn, vì Hard chỉ rút ngắn khoảng ôn vừa phải. "Nhanh → Easy" rủi ro hơn, vì Easy thổi phồng mạnh độ bền S, và sai số này cộng dồn qua nhiều tháng (suy luận).

**Mức bằng chứng:** **vừa** cho "thời gian chứa thông tin nhưng nhiễu"; **yếu** cho mọi luật tự chấm cụ thể (chưa có thí nghiệm nào chứng minh tự chấm theo thời gian giúp FSRS).

**Đề xuất cho ChunkUp.**
- Luật Hard:
  - Tính trung vị theo từng kỹ năng, trên 100–200 câu đúng gần nhất (hiện tại là 50).
  - Với bài gõ, trừ đi thời gian gõ dự kiến (số ký tự × số ms/ký tự của chính người học).
  - Nâng ngưỡng Hard từ 2× lên **2,5× trung vị**.
  - Bỏ qua lượt nào quá 90 giây hoặc có lúc tab bị ẩn (`visibilitychange`). Ghi các lượt này là "thiếu thời gian" thay vì chấm Hard.
- Luật Easy:
  - Chỉ áp dụng cho `recognize` (có thể thêm `cloze`).
  - Điều kiện: nhanh hơn 0,5× trung vị, S ≥ 7 ngày, 3 lần gần nhất không có Again, và không ngay sau một lần gặp trong cùng ngày.
  - **Không bao giờ tự chấm Easy cho `produce`.**
- Hiện điểm tự chấm khoảng 1 giây kèm nút sửa một chạm. Ghi `gradeSource: 'auto' | 'manual'` vào log.
- Dùng thời gian làm tín hiệu phụ: thẻ đúng nhưng chậm được hỏi lại muộn hơn trong phiên, không tạo thêm điểm FSRS.
- Kiểm tra lại sau 3 tháng: nếu thẻ tự chấm Easy quên nhiều hơn dự đoán thì tắt luật Easy.
- Các luật "dùng gợi ý / sai chính tả nhẹ / sai dạng từ → Hard" có thể giữ. Điều quan trọng là áp dụng **nhất quán**, vì FSRS sẽ tự thích nghi với một cách ánh xạ ổn định.

### Câu 10. Cụm cứng đầu: chẩn đoán nguyên nhân trước, chữa một việc mỗi lần

**Kết luận.** "Leech" (cụm cứng đầu) là một quy ước thực hành, không phải khái niệm nghiên cứu. Anki mặc định gắn cờ ở 8 lần quên và cho phép tạm hoãn ([Anki manual](https://docs.ankiweb.net/manual/leeches)). Các cách cứu có bằng chứng tốt nhất cho những liên kết hình thức–nghĩa khó nhớ:

- **Từ khoá gợi nhớ kết hợp luyện nhớ lại.** Cách này hơn đọc lại ngay cả khi luyện nhớ một mình chưa đủ ([Qu và cộng sự 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC10839596)). Nó hơn chỉ dùng từ khoá sau 1 tuần ([Miyatsu & McDaniel 2019](https://link.springer.com/10.3758/s13421-019-00936-2)), và hơn chỉ luyện nhớ cho từ vựng chủ động về lâu dài ([Chiu & Hawkins 2023](https://doaj.org/article/035cb63742544fc19fcd8228faec5938)).
- **Bài đối chiếu**, khi nguyên nhân là nhầm với cụm khác (Nakata & Suzuki 2019).
- **Thử trước rồi xem phản hồi.** Bằng chứng ở đây lẫn lộn ([Potts & Shanks](https://discovery-pp.ucl.ac.uk/id/eprint/1399515/1/RPottsLastRevision.pdf); Seabrooke 2019).

Liệu trình chữa hiện tại gồm hiện lại cả 4 tầng, lỗi hay gặp, cụm dễ nhầm, bắt viết 2 câu riêng và nhại 3 lần. Như vậy là **quá nặng và không nhắm đúng nguyên nhân**. Việc bắt viết câu khi chưa nhớ nổi hình thức còn đi ngược Barcroft (2004). Các ghi chú cũng **lệch nhau về ngưỡng**: một ghi chú đề xuất 6–8 lần quên, ghi chú kia đề xuất 4 lần để chữa và 8 lần để hoãn. Không có nghiên cứu nào so sánh tạm hoãn với giữ lại.

**Mức bằng chứng:** **vừa** cho từ khoá kết hợp luyện nhớ và cho bài đối chiếu khi bị nhầm; **yếu** cho mọi ngưỡng và cho chính sách tạm hoãn.

**Đề xuất cho ChunkUp.**
- Giữ mốc 4 lần quên, nhưng biến nó thành **bước chẩn đoán tự động** dựa trên log nhầm lẫn và kỹ năng đang hỏng.
- Mỗi vòng chỉ chữa **một** việc, tối đa khoảng 3 phút:

| Nguyên nhân | Cách chữa |
|---|---|
| Nhầm với cụm khác | Bài đối chiếu |
| Không nhớ được hình thức | Người học tự viết một từ khoá hoặc liên tưởng âm tiếng Việt, rồi luyện nhớ đến khi đúng 2 lần, cách nhau vài thẻ |
| Biết hình thức nhưng dùng sai | Câu neo + 1 câu tự viết, chỉ khi đã nhớ được hình thức |
| Phát âm | Nhại 2–3 lần |

- Hiện "lỗi hay gặp" sau khi người học đã thử, không hiện trước.
- Ở mốc 8 lần quên, cho ba lựa chọn:
  - viết lại thẻ;
  - hoãn 30 ngày rồi đưa vào lại như cụm mới;
  - giữ nguyên.
- Không xoá cứng; xoá mềm theo CLAUDE.md.
- Ghi lại đã dùng cách chữa nào để sau này đo hiệu quả trên chính người học. Có thể dùng thêm tín hiệu "độ khó D của FSRS chạm trần".

### Câu 11. Động lực: XP theo điểm tạo động cơ chấm gian, còn ngày nghỉ phép là thiết kế đúng

**Kết luận.**

*Thói quen.* Một thói quen hằng ngày cần trung vị khoảng **66 ngày** để thành tự động, dao động từ 18 đến 254 ngày (con số 254 là ngoại suy). Bỏ lỡ một ngày gần như không ảnh hưởng ([Lally và cộng sự 2010](https://bps.org.uk/research-digest/how-form-habit)). Kế hoạch dạng "Nếu [tình huống], thì tôi sẽ [hành động]" có hiệu ứng **d = 0,65** trên 94 thử nghiệm ([Gollwitzer & Sheeran 2006](https://www.socmot.uni-konstanz.de/publications/implementation-intentions-and-goal-achievement-meta-analysis-effects-and-processes)).

*Trò chơi hoá.* Trò chơi hoá giúp kết quả học, g = 0,49, và động lực, g = 0,36, nhưng hiệu ứng động lực kém ổn định ([Sailer & Homner 2020](https://link.springer.com/article/10.1007/s10648-019-09498-w)). Can thiệp càng ngắn thì hiệu ứng càng lớn, dấu hiệu của hiệu ứng mới lạ ([Bai, Hew & Huang 2020](https://www.gbl.uzh.ch/quartz/references/Bai-et-al.-(2020))).

*Phần thưởng.* Phân tích 128 nghiên cứu cho thấy ([Deci, Koestner & Ryan 2001](https://selfdeterminationtheory.org/SDT/documents/2001_DeciKoestnerRyan.pdf)):
- Phần thưởng **phụ thuộc vào thành tích**, khi không phải ai cũng được mức tối đa, làm suy giảm động lực nội tại mạnh nhất (**d = −0,88**).
- Lời khen mang tính thông tin làm tăng động lực (+0,66).
- Lời khen mang tính kiểm soát làm giảm động lực (−0,44).

XP của ChunkUp chỉ là điểm tượng trưng nên tác động có thể yếu hơn. Nhưng vấn đề lớn hơn là **người dùng tự chấm mình, nên XP cao hơn cho Easy khuyến khích chấm dễ**, làm FSRS kéo dài khoảng ôn sai và gây quên thật (suy luận).

*Ngày nghỉ phép.* "Ngày nghỉ dự phòng" giúp kiên trì: tăng tới 20% số bước đi và tăng tới 40% số ngày đạt mục tiêu ([Sharif & Shu 2021](https://anderson-review.ucla.edu/wp-content/uploads/2021/03/Sharif-Shu_EmergencyReserveFailure_OBHDP2019.pdf)). Tuy vậy, một luận văn thử lặp lại kết quả này không thành công ([Utrecht](https://studenttheses.uu.nl/handle/20.500.12932/44466)). Duolingo giới hạn 2 lần đóng băng chuỗi và báo cáo tăng 0,38% người học hằng ngày. Đây là số liệu của công ty ([Duolingo blog](https://blog.duolingo.com/how-duolingo-streak-builds-habit)).

**Mức bằng chứng:** **mạnh** cho kế hoạch "Nếu–thì" và cho tác hại của phần thưởng phụ thuộc thành tích; **vừa** cho trò chơi hoá nói chung và cho ngày nghỉ dự phòng; **yếu** cho các số liệu Duolingo và cho con số 66 ngày khi áp dụng vào việc học.

**Đề xuất cho ChunkUp.**
- **XP phẳng:** +10 cho mỗi lượt ôn bất kể điểm. Có thể thưởng thêm khi học cụm mới hoặc khi ôn hết thẻ đến hạn. Ghi rõ trên giao diện: "Quên cũng được điểm — chấm thật thì máy xếp lịch đúng".
- **Chuỗi ngày (streak):**
  - Tách thành hai mức: "giữ chuỗi" chỉ cần rất ít (ví dụ ≥ 5 lượt hoặc ≥ 3 phút), còn "vòng mục tiêu" là mục tiêu đầy đủ của ngày.
  - Giữ 2 ngày nghỉ phép, tự động áp dụng, hiển thị như quỹ dự phòng ("còn 2 ngày nghỉ").
- **Kế hoạch "Nếu–thì":** thêm màn hình để người dùng tự viết, ví dụ "Sau khi pha cà phê sáng, tôi sẽ mở ChunkUp ôn 5 phút". Lời nhắc trích lại đúng câu đó.
- **Vườn trí nhớ:**
  - Lấy vườn làm thước đo tiến bộ chính, lớn lên theo mốc độ bền.
  - Cây không bao giờ chết, chỉ "khát nước" khi quá hạn.
- Dùng lời khen mang tính thông tin, ví dụ "'make a decision' đã nhớ được 3 tuần".
- Thỉnh thoảng thay đổi kiểu chúc mừng để giữ cảm giác mới.
- Không thêm bảng xếp hạng hay mua lại chuỗi.
- Sau khoảng 66 ngày dùng đều, hỏi người dùng có muốn giảm xuống 1 lời nhắc mỗi ngày không.

---

## Bảng đề xuất thay đổi cho ChunkUp

| # | Thay đổi | Lý do | Nguồn | Mức bằng chứng | Ưu tiên | Ảnh hưởng tải ôn | Đổi ngưỡng/thuật toán docs/03, cần chủ dự án duyệt? |
|---|---|---|---|---|---|---|---|
| 1 | XP phẳng +10/lượt, không phụ thuộc Again/Hard/Good/Easy | Phần thưởng theo thành tích làm giảm động lực mạnh nhất; khuyến khích chấm dễ làm hỏng FSRS | [Deci và cộng sự 2001](https://selfdeterminationtheory.org/SDT/documents/2001_DeciKoestnerRyan.pdf) | Mạnh (suy giảm động lực); yếu (động cơ chấm gian là suy luận) | **Cao** | Không đổi trực tiếp; gián tiếp giảm quên do chấm sai | Không (docs/07), nhưng là thiết kế đã chốt nên vẫn hỏi |
| 2 | Tự chấm Easy chỉ cho `recognize` (có thể thêm `cloze`), cần S ≥ 7, không có lapse gần đây; không bao giờ cho `produce` | Thứ tự thời gian theo điểm chỉ đúng ở 39,8% người dùng; Easy thổi phồng S | [Expertium](https://expertium.github.io/Buttons.html) | Vừa (dữ liệu lớn, chưa bình duyệt) | **Cao** | Tăng nhẹ (ít khoảng ôn bị kéo dài sai) | **Có** (mục 3) |
| 3 | Hard ở mức 2,5× trung vị, chuẩn hoá theo độ dài câu, trung vị trên 100–200 lượt, bỏ qua lượt > 90 giây hoặc tab ẩn | Thời gian bị nhiễu do gián đoạn và độ dài câu | [Expertium](https://expertium.github.io/Buttons.html) | Vừa/yếu | **Cao** | Giảm nhẹ (ít Hard oan) | **Có** (mục 3) |
| 4 | Giới hạn 3 lần sai/thẻ/ngày; khoảng chèn 3–5 → 8–12 thẻ → cuối phiên; lần 3 chỉ xem rồi để mai | Tiêu chí 1 lần đúng là đủ; lặp thêm cho lợi ích giảm dần; ngân sách 30 phút | [Rawson & Dunlosky 2022](https://journals.sagepub.com/doi/full/10.1177/09637214221100484); [Rohrer 2005](https://digitalcommons.usf.edu/psy_facpub/1772/) | Vừa (giới hạn cụ thể: yếu) | **Cao** | Giảm thời gian phiên | **Có** (mục 6, bước 8) |
| 5 | Chỉ lần trả lời đầu tiên trong ngày tác động đầy đủ lên FSRS; lần sai lặp lại không đẩy D thêm | FSRS-6 dự đoán kém trong cùng ngày; tránh D bị phồng | [srs-benchmark](https://github.com/open-spaced-repetition/srs-benchmark) | Yếu–vừa | Vừa | Giảm nhẹ | **Có** |
| 6 | Liệu trình chữa cụm cứng đầu: chẩn đoán → chữa 1 nguyên nhân, ≤ 3 phút; bỏ bắt viết 2 câu khi chưa nhớ hình thức | Liệu trình hiện tại quá nặng; viết câu hại việc học hình thức | [Qu 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC10839596); [Barcroft 2004](https://profiles.wustl.edu/en/publications/effects-of-sentence-writing-in-second-language-lexical-acquisitio/) | Vừa (cách chữa); yếu (ngưỡng) | **Cao** | Giảm | **Có** (mục 5) |
| 7 | Mốc 8 lần quên: viết lại / hoãn 30 ngày rồi học lại như mới / giữ; ghi log cách chữa | Theo quy ước Anki; chưa có nghiên cứu về hoãn | [Anki manual](https://docs.ankiweb.net/manual/leeches) | Yếu | Vừa | Giảm | **Có** (mục 5) |
| 8 | Nhắc 1 lần chính + 1 lần cứu (tối đa 2); tắt khi đã ôn hết hoặc đạt mục tiêu; giảm nhắc nếu bị bỏ qua | Mỗi thông báo tác động nhỏ, giảm dần khi lặp lại; giờ chính xác không quan trọng | [Yancey & Settles 2020](https://research.Duolingo.com/papers/yancey.kdd20.pdf); [Bidargaddi 2018](https://mhealth.jmir.org/2018/11/e10123) | Vừa (tác động nhỏ); yếu (số lần) | **Cao** | Không | **Có** (mục 8) |
| 9 | Xoay vòng 5–10 mẫu câu nhắc; ghi tỉ lệ nhắc → học trong 2 giờ; hiện số cụm và số phút | Hiệu ứng mới lạ; đo trên chính người dùng | [Yancey & Settles 2020](https://research.Duolingo.com/papers/yancey.kdd20.pdf) | Vừa (công ty, có bình duyệt) | Vừa | Không | Có (nhẹ, mục 8) |
| 10 | Kế hoạch "Nếu–thì" khi cài đặt; streak hai mức (giữ chuỗi rất nhỏ / vòng mục tiêu) | d = 0,65; bỏ một ngày không phá thói quen | [Gollwitzer & Sheeran 2006](https://www.socmot.uni-konstanz.de/publications/implementation-intentions-and-goal-achievement-meta-analysis-effects-and-processes); [Lally 2010](https://bps.org.uk/research-digest/how-form-habit) | Mạnh / vừa | Vừa | Không | Không (docs/07) |
| 11 | Câu neo cho 1–2 lần ôn đầu rồi mới xoay câu; quay về câu neo sau khi quên | Neo giúp nhớ nghĩa lúc đầu; đa dạng giúp áp dụng về sau | [Hulme 2023](https://link.springer.com/10.3758/s13423-023-02316-z); [Chen 2026](https://www.polyu.edu.hk/lst/research/publications/journal-papers/2026/0619-the-effect-of-contextual-diversity/) | Vừa | Vừa | Không | **Có** (mục 2.3) + thêm trường dữ liệu |
| 12 | "Nhớ như in" → duy trì với r = 0,80 vô thời hạn thay vì nghỉ hẳn rồi kiểm tra lại một lần | Permastore cần học nhiều; một thẻ có S ≥ 365 chưa phải vĩnh viễn | [Bahrick 1984](https://pubmed.ncbi.nlm.nih.gov/6242406/) | Yếu–vừa | Vừa | Tăng rất nhẹ (~1 lượt/3+ năm/cụm) | **Có** (mục 4) |
| 13 | Sau ~1.000 lượt/kỹ năng: fit tham số, chạy sim với r từ 0,80 đến 0,93, chọn r rồi nâng thêm 0,02–0,03 | Giá trị r hiện chỉ dựa trên mô phỏng; mô phỏng có thiên lệch chọn r thấp | [FSRS wiki](https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-optimal-retention); [AnkiWeb](https://forums.ankiweb.net/t/fixing-low-optimal-retention-bias/68506.md) | Yếu | Vừa | Tuỳ kết quả | **Có** (mục 1.3, 9) |
| 14 | Ghi tỉ lệ đúng theo kỹ năng để chỉnh ngưỡng mở khoá; có thể hạ ngưỡng `produce` xuống ~7 ngày nếu đúng ≥ 70% | Mục tiêu là dùng cụm chủ động; giữ vùng "khó mà làm được" | [Nakata 2016](https://www.degruyterbrill.com/document/doi/10.1515/iral-2015-0022/html?lang=en); [Rowland 2014](https://pubmed.ncbi.nlm.nih.gov/25150680/) | Yếu (ngưỡng) | Vừa | Hạ ngưỡng thì tăng nhẹ thẻ `produce` | **Có** (mục 2.1) |
| 15 | Trắc nghiệm: hiện nghĩa của đáp án nhiễu đã chọn; không dùng nghĩa gần đồng nghĩa hay lỗi sai làm đáp án nhiễu | Đáp án nhiễu có thể cấy nhầm vào trí nhớ; bài nối dạy sai | [Roediger & Marsh 2005](https://pmc.ncbi.nlm.nih.gov/articles/PMC4094137); [Boers 2014](https://ir.lib.uwo.ca/edupub/92) | Mạnh / vừa | Vừa | Không | Có (nhẹ, nguồn đáp án nhiễu ở mục 2.1) |
| 16 | Nới luật tách chủ đề; cấm học mới cùng ngày và xếp liền nhau các cụm gần nghĩa, cùng động từ lõi, giống hình thức | Trộn xen kẽ từ vựng g = −0,39; học cụm gần nghĩa cùng lúc tăng lỗi nhầm; nhóm theo tình huống thì có lợi | [Brunmair & Richter 2019](https://www.psychologie.uni-wuerzburg.de/fileadmin/06020400/2019/Brunmair_Richter_in_press__2019_META-ANALYSIS_OF_INTERLEAVED_LEARNING.pdf); [Nakata & Suzuki 2019](https://www.cambridge.org/core/services/aop-cambridge-core/content/view/F58BA8D70385603B9C42E408BFCB8A10/S0272263118000219a.pdf/effects-of-massing-and-spacing-on-the-learning-of-semantically-related-and-unrelated-words.pdf) | Vừa | Vừa | Không | **Có** (mục 6, bước 6–7) |
| 17 | Thứ tự hàng đợi: khối trộn, ≤ 2 thẻ dự đoán sai liền nhau, thay cho "R thấp nhất trước" thuần tuý | Tránh một chuỗi thất bại ở đầu phiên | Suy luận từ [Bjork & Bjork 2011](https://bjorklab.psych.ucla.edu/wp-content/uploads/sites/13/2016/04/EBjork_RBjork_2011.pdf) | Yếu | Thấp | Không | **Có** (mục 6, bước 3) |
| 18 | Trường `congruency` + ghi chú đối chiếu tiếng Việt; "lỗi hay gặp" tập trung vào giới từ | Cụm không tương đương khó hơn, đã lặp lại với người Việt | [Vu & Peters 2023](https://onlinelibrary.wiley.com/doi/abs/10.1002/tesq.3111); [Badger & Cao](https://www.degruyterbrill.com/document/doi/10.1515/applirev-2020-0035/html) | Mạnh / vừa | Vừa | Không | Không (docs/04, schema) |
| 19 | Thêm một lần ôn sớm cho cụm không tương đương | Suy luận; chưa ai thử | [Peters 2016](https://www.researchgate.net/publication/271841218_The_learning_burden_of_collocations_The_role_of_interlexical_and_intralexical_factors) | Yếu | Thấp | Tăng nhẹ | **Có** |
| 20 | Gõ sai ở `cloze`/`produce`: hiện chỗ khác + gõ lại câu đúng; lỗi lặp lại thì kiểm tra lại sau 1–2 ngày | Lỗi tự tin dễ quay lại sau một thời gian | [Butler, Fazio & Marsh 2011](https://pubmed.ncbi.nlm.nih.gov/21989771/) | Yếu–vừa (suy luận) | Vừa | Tăng vài giây mỗi lỗi | Có (nhẹ) |
| 21 | "Thực ra mình đúng" chỉ dùng được khi khoảng sửa nhỏ hoặc nằm trong danh sách biến thể; chấm Good; luôn hiện đáp án cạnh câu trả lời | Tự chấm dễ tự tin quá mức; đáp án đặt cạnh giúp giảm điều đó | [Dunlosky & Rawson 2012](https://link.springer.com/article/10.1007%2Fs11409-016-9159-5) | Vừa | Vừa | Không | **Có** (mục 3) |
| 22 | Nhại theo: chấm nhận dạng giọng nói theo từng từ của cụm; không đưa vào FSRS; phát lại bản ghi âm | Nhại là bắt chước, không phải nhớ lại; chưa có bằng chứng giúp nhớ cụm | [Whitworth & Rose 2025](https://www.tandfonline.com/doi/full/10.1080/29984475.2025.2546827); [Kang 2013](https://ibl.kb.nl/article/00000000222180/20/6/11/lang/uk) | Vừa | Vừa | Không | Có (nhẹ) |
| 23 | Giọng đọc: chỉ ngắt ở biên ngoài cụm; luôn kết thúc bằng bản 1.0; người học chỉnh được tốc độ | Nói chậm không chắc giúp nghe được tốc độ tự nhiên | [System 2025](https://www.sciencedirect.com/science/article/pii/S0346251X25002623); [Lin](https://ira.lib.polyu.edu.hk/bitstream/10397/99882/1/Lin_Formulaic_Language_Speech.pdf) | Yếu–vừa | Thấp | Thêm vài giây | Không (docs/06) |
| 24 | Bài "nghe rồi điền": theo dõi tỉ lệ đúng riêng; có thể phạt nhẹ hơn khi sai | Đây là biến thể khó hơn; hình thức kiểm tra nên khớp với cách học | [Sydorenko 2010](https://files.core.ac.uk/download/pdf/84321208.pdf) | Yếu | Thấp | Giảm nhẹ | **Có** |
| 25 | Ưu tiên lần ôn ngày hôm sau cho cụm mới hôm qua; gợi ý học cụm mới buổi tối | Khoảng cách có giấc ngủ ở giữa mang lại lợi ích bền | [Bell 2014](https://www.yorku.ca/ncepeda/publications/BKSW2014.pdf); [Mazza 2016](https://Www.Gwern.net/doc/psychology/spaced-repetition/2016-mazza.pdf) | Vừa / yếu | Thấp | Không | Có (nhẹ, mục 6) |
| 26 | Điều tiết cụm mới theo tải dự báo 7 ngày; ghi rõ đơn vị (cụm hay thẻ) | Chi phí của cụm mới chỉ hiện ra sau 7–14 ngày | Suy luận từ [FSRS wiki](https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-optimal-retention) | Yếu | Vừa | Giảm đỉnh tải | **Có** (mục 7) |
| 27 | Viết câu riêng / tầng 4 chỉ mở sau khi nhớ đúng ở một ngày sau; mỗi kiểu biến đổi dạy riêng trước | Viết câu sớm hại việc học hình thức; trộn kiểu chỉ có lợi khi rải qua nhiều phiên | [Barcroft 2004](https://profiles.wustl.edu/en/publications/effects-of-sentence-writing-in-second-language-lexical-acquisitio/); [Pan 2019](https://sc-pan.github.io/pdf/PTLOR_2019W.pdf) | Vừa | Vừa | Giảm | Có |
| 28 | `recognize`: bỏ bước 1m nếu trả lời đúng ngay lần đầu | Bước học trong ngày chỉ có lợi ngắn hạn và là phần yếu của FSRS-6 | [Rohrer 2005](https://digitalcommons.usf.edu/psy_facpub/1772/); [srs-benchmark](https://github.com/open-spaced-repetition/srs-benchmark) | Yếu–vừa | Thấp | Giảm nhẹ | **Có** (mục 1.6, 2.4) |

---

## Những gì hiện tại đã đúng, nên giữ

**Kiến trúc lập lịch đứng trên phần bằng chứng mạnh nhất.**
- Dùng FSRS với kế hoạch cá nhân hoá tham số sau 1.000 lượt. Đây là hướng mà nghiên cứu lập lịch cá nhân hoá ủng hộ (Lindsey 2014).
- Khoảng ôn tính theo ngày, kết hợp mốc 4:00 sáng, gần với đơn vị "một giấc ngủ" (Bell 2014).
- Khoảng tối đa 3650 ngày không mâu thuẫn với nghiên cứu về khoảng cách tối ưu.
- Kế hoạch so FSRS-6 với FSRS-7 trên log thật, cùng thiết kế `reviewLogs` chỉ thêm không sửa, tạo nền cho mọi phép kiểm tra sau này.

**Thang kỹ năng dựa trên việc tự nhớ lại.** Thứ tự `recognize` → `cloze` → `produce` hướng tới dạng nhớ lại và tự viết, là dạng cho lợi ích lớn nhất. Luật chỉ cho kỹ năng thấp nghỉ khi kỹ năng cao đã có S ≥ 21 bảo đảm người học không mất luyện tập trước khi kỹ năng đích vững. Tách r theo kỹ năng (rẻ thì r thấp hơn, kỹ năng đích thì r cao hơn) là hợp lý, dù chưa có thí nghiệm cho đúng cặp 0,85/0,90.

**Vòng học trong phiên và phản hồi.**
- Tiêu chí "đúng 1 lần rồi thôi" khớp với nghiên cứu học lại nhiều phiên. Chỉ cần thêm giới hạn số lần sai.
- Luật "mỗi cụm 1 kỹ năng mỗi ngày" tạo giãn cách giữa các kỹ năng.
- Phản hồi ngay bằng đáp án đúng kèm câu đầy đủ, hiện cả sau câu trả lời đúng, khớp với bằng chứng mạnh về phản hồi.
- Nút "Mình đoán mò" là thông tin siêu nhận thức chính xác.
- Log `auto = false` khi người dùng sửa điểm đã sẵn cho việc kiểm tra về sau.
- Luật chỉ tự chấm Easy từ lần ôn thứ 3 và trung vị tính riêng theo kỹ năng đã đi đúng hướng.

**Xử lý nhầm lẫn và thứ tự học.** Theo dõi cặp nhầm (A, B), không giới thiệu A và B cùng ngày, và tạo bài đối chiếu khi đã nhầm từ 2 lần trở lên đều khớp với Nakata & Suzuki (2019). Thứ tự "viết thử rồi mới nhại" ở `produce` đúng với Kang (2013) và Hamada (2014).

**Âm thanh.** Tốc độ 0,85 chỉ chậm nhẹ. Cách đọc cả câu một lượt, đặt dấu phẩy ở ranh giới cụm, phù hợp với việc cụm cố định thường nằm gọn trong một đơn vị ngữ điệu.

**Động lực.**
- Hai ngày nghỉ phép mỗi tháng khớp với nghiên cứu về "ngày nghỉ dự phòng" và với mức giới hạn 2 của Duolingo.
- Chính sách không phạt, không doạ mất chuỗi là đúng.
- Vườn trí nhớ gắn với độ bền thật là yếu tố trò chơi hoá hợp lý thuyết nhất, vì nó phản hồi về năng lực chứ không phải điểm số tuỳ tiện.
- Mức "không nhắc trong 60 phút sau khi học" và trần số lần nhắc là hướng đúng, chỉ cần hạ trần xuống.
- Luật "nhớ như in" đòi 3 lần `produce` không có Again là một tiêu chí nhiều phiên vững vàng.

---

## Giới hạn của báo cáo

**Nguồn chủ yếu là bản tóm tắt.**
- Báo cáo này chỉ tổng hợp từ 5 ghi chú nghiên cứu. Bản thân báo cáo không mở lại bất kỳ nguồn nào.
- Theo chính các ghi chú, rất nhiều nguồn chỉ đọc được phần tóm tắt, bản ghi thư viện hoặc bài trích dẫn lại. Lý do là toàn văn bị chặn (lỗi 403/405) hoặc PDF không trích được chữ.
- Toàn văn của Rowland (2014), Adesope (2017), Yang (2021), các bài Rawson & Dunlosky (2011/2013/2022), Vaughn (2016), Mettler (2016) và Li & Lei (2024) **chưa được đọc**.
- Các con số theo nhóm con, ví dụ g theo dạng bài kiểm tra, g có/không phản hồi, hay tỉ lệ thành công ≤ 50% so với > 75%, là số thứ cấp và **không khớp nhau giữa các nguồn trích**.
- Con số tự tin quá mức 55% → 25% chưa xác định được nguồn gốc.
- Hiệu ứng explicit d = 2,283 so với implicit d = 1,032 của Li & Lei chưa đối chiếu với bản gốc.

**Có những mâu thuẫn chưa giải quyết.** Báo cáo giữ chúng hiển thị thay vì chọn một bên:
- Độ lớn lợi ích của phản hồi: Rowland và Adesope bất đồng.
- Phản hồi muộn so với phản hồi ngay.
- Đoán trước khi học: Potts & Shanks so với Seabrooke.
- Vừa đọc vừa nghe so với chỉ đọc: các nghiên cứu Vu & Peters so với nghiên cứu ở Tây Ban Nha.
- Đa dạng ngữ cảnh: Chen 2026 so với Hulme 2023.
- Ngưỡng cụm cứng đầu: 4, 6–8 hay 8 lần quên.
- Giới hạn số lần sai so với nguyên tắc "phải đúng ít nhất 1 lần".

**Phần lớn bằng chứng không làm trên đúng đối tượng của ChunkUp.** Gần như mọi nghiên cứu về giãn cách, kiểm tra và độ khó có ích được làm trên từ đơn, sự kiện hoặc định nghĩa, không phải **cụm nhiều từ hay khung câu**. Các nghiên cứu riêng về người Việt chủ yếu về học ngẫu nhiên qua đọc, với cụm động từ + danh từ và tính từ + danh từ. Chưa có nghiên cứu cho cụm động từ (phrasal verb) hay mẫu câu như "allow sb to V".

**Nhiều quyết định chưa có nghiên cứu nào.** Các vấn đề sau chỉ dựa trên mô phỏng, quy ước thực hành hoặc suy luận:
- Các ngưỡng mở khoá kỹ năng 3/10/21 ngày.
- Giá trị r cụ thể (chỉ có mô phỏng FSRS).
- Giới hạn số lần sai trong phiên.
- Ngưỡng cụm cứng đầu và chính sách tạm hoãn (chỉ có quy ước của Anki).
- Thứ tự hàng đợi.
- Luật tự chấm theo thời gian (chỉ có phân tích cộng đồng chưa bình duyệt).
- Số lần nhắc tối ưu mỗi ngày.
- Ngưỡng "nhớ như in".

**Một số nguồn có hạn chế riêng.**
- Số liệu Duolingo là số liệu công ty. Chỉ bài KDD 2020 có bình duyệt.
- Nghiên cứu giấc ngủ của Mazza có mẫu nhỏ và bị lẫn với yếu tố giờ học.
- Lally (2010) nghiên cứu hành vi sức khoẻ, không phải việc học.

**Một số mục bị loại khỏi báo cáo.** Các nội dung mà ghi chú chỉ nhớ từ kiến thức nền, không có đường dẫn kiểm chứng, đã bị loại. Ví dụ: Pashler 2005 về phản hồi đúng/sai, Webb & Kagimoto, hiệu ứng "gần đích thì tăng tốc", và nhận định "khoảng cách quá ngắn hại hơn quá dài" của Cepeda 2008.

**ChunkUp chỉ có một người dùng.** Không nghiên cứu nhóm nào cho biết chắc điều gì đúng với riêng người này. Vì vậy, nhiều đề xuất trong báo cáo được viết dưới dạng "ghi log rồi tự kiểm tra trên dữ liệu của chính bạn".

---

## Kết luận

Câu hỏi quan trọng nhất với ChunkUp không còn là "FSRS-6 hay FSRS-7" hay "r = 0,85 hay 0,90". Câu hỏi là **điểm chấm đưa vào FSRS có trung thực không**. Mô hình chỉ tốt bằng dữ liệu nó nhận vào. Hiện có bốn nguồn có thể làm lệch điểm một cách có hệ thống: XP theo điểm, luật "nhanh thì Easy", các lần Again lặp lại trong một phiên, và nút sửa điểm không ràng buộc. Cả bốn đều sửa được với chi phí thấp, và nên sửa *trước* khi fit tham số cá nhân sau 1.000 lượt. Nếu fit trên dữ liệu đã lệch, kết quả cũng sẽ lệch theo.

Hướng đi thứ hai là biến ChunkUp thành một phòng thí nghiệm với một người tham gia. Phần lớn ngưỡng trong docs/03 không có nghiên cứu nào chốt được: ngưỡng mở khoá, giới hạn số lần sai, ngưỡng cụm cứng đầu, tự chấm theo thời gian, số lần nhắc. Nhưng tất cả đều kiểm tra được trên log của chính người học. Vì vậy, nên thêm ngay các trường log rẻ tiền:
- `gradeSource`;
- tỉ lệ đúng theo kỹ năng và theo bài nghe/chữ;
- cách chữa cụm cứng đầu đã dùng;
- tỉ lệ lời nhắc dẫn đến một phiên học.

Như vậy, mỗi lần điều chỉnh ngưỡng sau này sẽ dựa trên dữ liệu thật của người học, không chỉ dựa trên suy luận từ các nghiên cứu làm với từ đơn.
