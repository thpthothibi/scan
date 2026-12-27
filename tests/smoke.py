from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
base=Path(__file__).resolve().parent
p=base/'synthetic_scan.jpg'
im=Image.new('RGB',(3800,4600),(78,78,78))
d=ImageDraw.Draw(im);d.rectangle((450,260,3200,4149),fill=(225,225,225));d.rectangle((450,260,1400,4149),fill=(150,150,150))
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',64)
for i in range(20):d.text((650,600+i*140),f'Tai lieu thu nghiem - Dong {i+1:02d}',font=font,fill=(30,30,30))
d.ellipse((2200,3500,2650,3950),outline=(180,15,20),width=17);d.text((2200,3690),'TEST',font=font,fill=(180,15,20))
im.save(p,quality=96)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__('os').environ.get('CHROMIUM_PATH','/tmp/chromium'),headless=True,args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1440,'height':900},accept_downloads=True)
 errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
 page.goto(__import__('os').environ.get('QVB_URL','http://127.0.0.1:8767/'));page.wait_for_timeout(1500)
 print('HOME', page.title(),page.locator('body').inner_text()[:1000])
 # specific import input with multiple and image/jpeg
 page.locator('input[type=file][multiple][accept*="image/jpeg"]').set_input_files(str(p))
 page.wait_for_timeout(5000)
 print('AFTER IMPORT',page.locator('body').inner_text()[:1800])
 print('BUTTONS',page.get_by_role('button').all_text_contents()[:60])
 page.screenshot(path=str(base/'smoke.png'))
 page.get_by_role('button',name='Tải PDF A4').click()
 page.get_by_text('Hồ sơ đã sẵn sàng').wait_for(timeout=60000)
 with page.expect_download() as di: page.get_by_role('button',name='Tải về máy').click()
 di.value.save_as(str(base/'test-export.pdf'))
 import fitz,zipfile
 pdf=fitz.open(base/'test-export.pdf')
 assert len(pdf)==1
 imgs=pdf[0].get_images(full=True);print('PDF image sizes',[(x[2],x[3]) for x in imgs])
 assert max(imgs[0][2],imgs[0][3])>=3450, 'resolution too low'
 print('PDF validated',pdf[0].rect)
 page.get_by_role('button',name='Đóng',exact=True).last.click()
 page.get_by_role('button',name='Xuất tệp',exact=True).click()
 page.get_by_text('Tự động đọc kỹ tiếng Việt các trang chưa nhận dạng khi xuất Word').click()
 page.get_by_role('button',name='Word có thể chỉnh sửa (.docx)',exact=False).click()
 page.get_by_text('Hồ sơ đã sẵn sàng').wait_for(timeout=60000)
 with page.expect_download() as di: page.get_by_role('button',name='Tải về máy').click()
 di.value.save_as(str(base/'test-export.docx'))
 with zipfile.ZipFile(base/'test-export.docx') as z:assert 'word/document.xml' in z.namelist(); print('DOCX validated')
 page.get_by_role('button',name='Đóng',exact=True).last.click()
 page.get_by_role('button',name='Về bản đã lưu').click()
 # Native camera file chooser using a synthetic photo; no physical camera in CI
 page.get_by_role('button',name='Quét ngay',exact=True).first.click()
 page.locator('input[type=file][capture=environment]').set_input_files(str(p))
 page.get_by_text('Ảnh nguồn 3800 × 4600 px').wait_for(timeout=60000)
 print('Native camera file-input path validated')
 page.get_by_role('button',name='Về bản đã lưu').click()
 # PDF vector-preserving split, not the scan route
 v=fitz.open();pr=v.new_page();pr.insert_text((72,72),'VECTOR_TEXT_TEST');v.save(base/'vector-source.pdf');v.close()
 page.get_by_role('button',name='Tách PDF',exact=True).first.click()
 page.locator('input[type=file][accept=".pdf,application/pdf"]').last.set_input_files(str(base/'vector-source.pdf'))
 page.get_by_role('button',name='Xuất tệp PDF',exact=True).click(timeout=60000)
 page.get_by_text('Hồ sơ đã sẵn sàng').wait_for(timeout=60000)
 with page.expect_download() as di: page.get_by_role('button',name='Tải về máy').click()
 di.value.save_as(str(base/'vector-split.pdf'))
 check=fitz.open(base/'vector-split.pdf');assert 'VECTOR_TEXT_TEST' in check[0].get_text();assert not check[0].get_images();print('Vector PDF split validated')
 print('ERRORS',errors);assert not errors
 b.close()
