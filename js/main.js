    let sealList = [
      {name:'苏合章',url:'images/苏合章.png'},
      {name:'苏公章',url:'images/苏公章.png'},
      {name:'安合章',url:'images/gza.png'},
      {name:'安公章',url:'images/公章.png'},
      {name:'无章',url:'images/tm.png'}
    ];
    let companySealList = [
      {name:'苏合章',url:'images/苏合章.png'},
      {name:'苏公章',url:'images/苏公章.png'},
      {name:'安合章',url:'images/gza.png'},
      {name:'安公章',url:'images/公章.png'},
    ];
    let customSeals = [], customCompanySeals = [];
    let manualSealPos = [{}];
    let manualCompanySeals = [];
    let previewSealPartImages = [];
    let previewCompanySealImgs = [];
    let pdfPageSizes = [], previewPdfDoc = null;
    let selectedPdfFile = null, selectedPdfFileType = null;
    let selectedSealIdx = 0, selectedCompanySealIdx = 0;
    let sealSide = 'right';
    let localMakeSeals = [];
    let finalPreviewShown = false;
    
    function renderSealList(selectedIdx = 0) {
      const wrap = document.getElementById('sealList');
      wrap.innerHTML = '';
      localMakeSeals = JSON.parse(localStorage.getItem("mySealLibrary") || "[]");
      let allSeals = [...localMakeSeals, ...sealList, ...customSeals];
      allSeals.forEach((seal, idx) => {
        const item = document.createElement('div');
        item.className = 'seal-item' + (idx==selectedIdx?' selected':'');
        item.tabIndex = 0;
        item.dataset.idx = idx;
        item.innerHTML = `<img class="seal-img" src="${seal.url}" alt="${seal.name}"><div>${seal.name}</div>`;
        item.onclick = function() {
          document.querySelectorAll('.seal-item').forEach(el=>el.classList.remove('selected'));
          item.classList.add('selected'); selectedSealIdx = idx;
          updatePreviewSeals();
        };
        item.onkeydown = e => { if(e.key==='Enter') item.click(); }
        wrap.appendChild(item);
      });
      const upBtn = document.createElement('div');
      upBtn.className = 'seal-upload-btn';
      upBtn.title = '上传自定义骑缝章';
      upBtn.innerHTML = '<span>+</span><div class="seal-upload-label">上传</div>';
      upBtn.onclick = ()=>document.getElementById('sealUploadInput').click();
      wrap.appendChild(upBtn);
    }
    renderSealList();
    
    function renderCompanySealList(selectedIdx = 0) {
      const wrap = document.getElementById('companySealList');
      wrap.innerHTML = '';
      localMakeSeals = JSON.parse(localStorage.getItem("mySealLibrary") || "[]");
      let allSeals = [...localMakeSeals, ...companySealList, ...customCompanySeals];
      allSeals.forEach((seal, idx) => {
        const item = document.createElement('div');
        item.className = 'companyseal-item' + (idx==selectedIdx?' selected':'');
        item.tabIndex = 0;
        item.dataset.idx = idx;
        item.innerHTML = `<img class="seal-img" src="${seal.url}" alt="${seal.name}"><div>${seal.name}</div>`;
        item.onclick = function() {
          document.querySelectorAll('.companyseal-item').forEach(el=>el.classList.remove('selected'));
          item.classList.add('selected'); selectedCompanySealIdx = idx;
          updatePreviewSeals();
        };
        item.onkeydown = e => { if(e.key==='Enter') item.click(); }
        wrap.appendChild(item);
      });
      const upBtn = document.createElement('div');
      upBtn.className = 'seal-upload-btn';
      upBtn.title = '上传自定义公章';
      upBtn.innerHTML = '<span>+</span><div class="seal-upload-label">上传</div>';
      upBtn.onclick = ()=>document.getElementById('companySealUploadInput').click();
      wrap.appendChild(upBtn);
    }
    renderCompanySealList();
    
    document.getElementById('sealUploadInput').addEventListener('change', function(e) {
      const file = this.files[0];
      if (!file) return;
      if (!/^image\/(png|jpeg|jpg)$/.test(file.type)) {
        alert('仅支持PNG/JPG格式图片');
        return;
      }
      const reader = new FileReader();
      reader.onload = function(ev) {
        const url = ev.target.result;
        const name = file.name.replace(/\.(png|jpg|jpeg)$/i,'') || '自定义骑缝章';
        customSeals.push({name: name, url: url});
        selectedSealIdx = localMakeSeals.length + sealList.length + customSeals.length - 1;
        renderSealList(selectedSealIdx);
        updatePreviewSeals();
      };
      reader.readAsDataURL(file);
      this.value = '';
    });
    
    document.getElementById('companySealUploadInput').addEventListener('change', function(e) {
      const file = this.files[0];
      if (!file) return;
      if (!/^image\/(png|jpeg|jpg)$/.test(file.type)) {
        alert('仅支持PNG/JPG格式图片');
        return;
      }
      const reader = new FileReader();
      reader.onload = function(ev) {
        const url = ev.target.result;
        const name = file.name.replace(/\.(png|jpg|jpeg)$/i,'') || '自定义公章';
        customCompanySeals.push({name: name, url});
        selectedCompanySealIdx = localMakeSeals.length + companySealList.length + customCompanySeals.length - 1;
        renderCompanySealList(selectedCompanySealIdx);
        updatePreviewSeals();
      };
      reader.readAsDataURL(file);
      this.value = '';
    });
    
    const dropArea = document.getElementById('dropArea');
    const pdfInput = document.getElementById('pdfFile');
    const fileStatus = document.getElementById('fileStatus');
    ['dragenter','dragover'].forEach(evt=>dropArea.addEventListener(evt,e=>{e.preventDefault();dropArea.classList.add('dragover');}));
    ['dragleave','drop'].forEach(evt=>dropArea.addEventListener(evt,e=>{e.preventDefault();dropArea.classList.remove('dragover');}));
    dropArea.addEventListener('drop', async e => {
      const file = e.dataTransfer.files[0];
      handlePdfUpload(file);
    });
    dropArea.addEventListener('click', () => pdfInput.click());
    pdfInput.addEventListener('change', e => {
      const file = pdfInput.files[0];
      handlePdfUpload(file);
    });
    
    document.addEventListener('DOMContentLoaded', function() {
      document.querySelectorAll('input[name="sealSide"]').forEach(radio => {
        radio.addEventListener('change', e => {
          sealSide = e.target.value;
          if (previewPdfDoc && pdfPageSizes.length) updatePreviewSeals();
        });
      });
    });
    
    function handlePdfUpload(file) {
      if (file && (file.name.toLowerCase().endsWith('.pdf') || file.name.toLowerCase().endsWith('.docx'))) {
        selectedPdfFile = file;
        selectedPdfFileType = file.name.toLowerCase().endsWith('.docx') ? 'docx' : 'pdf';
        fileStatus.textContent = file.name;
        if (selectedPdfFileType === 'pdf') {
          file.arrayBuffer().then(buf => {
            const copy = new Uint8Array(buf);
            previewPdf(copy.buffer, file.name, false);
          });
        } else {
          (async () => {
            try {
              fileStatus.textContent = file.name + ' (正在转换为PDF...)';
              const pdfBuf = await convertDocxToPdf(file);
              const copy = new Uint8Array(pdfBuf);
              previewPdf(copy.buffer, file.name.replace(/\.docx$/i, '.pdf'), false);
            } catch (e) {
              fileStatus.textContent = "Word转PDF失败";
              hidePdfPreview();
              alert(e.message || "Word转PDF失败");
            }
          })();
        }
      } else {
        alert('请上传PDF或Word(docx)文件！');
      }
    }
    
    function showPdfPreviewPanel() { document.getElementById('pdfPreviewPanel').style.display = ''; }
    function hidePdfPreview() {
      document.getElementById('pdfPreviewPanel').style.display = 'none';
      document.getElementById('pdfPreviewPages').innerHTML = '';
      if (previewPdfDoc) previewPdfDoc.cleanup();
      previewPdfDoc = null;
      pdfPageSizes = [];
      manualSealPos = [{}];
      manualCompanySeals = [];
      previewSealPartImages = [];
      previewCompanySealImgs = [];
    }
    
    async function previewPdf(pdfBuffer, filename, isFinalPreview = false) {
      const pdfjsLib = window['pdfjs-dist/build/pdf'];
      pdfjsLib.GlobalWorkerOptions.workerSrc = "https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
      const dataCopy = new Uint8Array(pdfBuffer);
      const loadingTask = pdfjsLib.getDocument({data: dataCopy.buffer});
      if (previewPdfDoc) previewPdfDoc.cleanup();
      previewPdfDoc = await loadingTask.promise;
      showPdfPreviewPanel();
      finalPreviewShown = isFinalPreview;
      document.getElementById('pdfPreviewTitle').textContent = `PDF预览（${filename}，${previewPdfDoc.numPages}页）`;
      const previewPages = document.getElementById('pdfPreviewPages');
      previewPages.innerHTML = '';
      pdfPageSizes = [];
    
      const containerWidth = previewPages.clientWidth || 800;
      for (let i = 1; i <= previewPdfDoc.numPages; i++) {
        const page = await previewPdfDoc.getPage(i);
        const originalViewport = page.getViewport({scale: 1});
        const scale = containerWidth / originalViewport.width;
        const viewport = page.getViewport({scale: scale});
    
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        canvas.className = 'pdf-preview-canvas';
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({canvasContext: ctx, viewport: viewport}).promise;
    
        pdfPageSizes.push({
          w: page.view[2],
          h: page.view[3],
          previewW: viewport.width,
          previewH: viewport.height,
          scale: scale
        });
    
        const wrap = document.createElement('div');
        wrap.className = 'pdf-preview-canvas-wrap';
        wrap.style.position = 'relative';
        wrap.style.width = viewport.width + 'px';
        wrap.style.height = viewport.height + 'px';
        wrap.appendChild(canvas);
        previewPages.appendChild(wrap);
      }
      if (!isFinalPreview) await updatePreviewSeals();
      previewPages.scrollTop = 0;
    }
    
    async function updatePreviewSeals() {
      if (!previewPdfDoc || !pdfPageSizes.length) return;
      if (finalPreviewShown) return; // 当前显示的是签章结果，不再叠加印章层
      let allSeals = [...localMakeSeals, ...sealList, ...customSeals];
      let allCompanySeals = [...localMakeSeals, ...companySealList, ...customCompanySeals];
      let sealUrl = allSeals[selectedSealIdx].url;
      let companySealUrl = allCompanySeals[selectedCompanySealIdx].url;
      let sealImg = await loadPreviewSealImg(sealUrl);
      let companySealImg = await loadPreviewSealImg(companySealUrl);
    
      let pageCount = previewPdfDoc.numPages;
      let sealPhysicalSizePt = 119.211;
      let sealParts = [];
      let sealPieceWidthPx = sealImg.width / pageCount;
      for (let i = 0; i < pageCount; i++) {
        let canvas = document.createElement('canvas');
        canvas.width = sealPieceWidthPx;
        canvas.height = sealImg.height;
        let ctx = canvas.getContext('2d');
        ctx.drawImage(sealImg, -i * sealPieceWidthPx, 0);
        sealParts.push(canvas);
      }
      previewSealPartImages = [];
      for (let i = 0; i < pageCount; i++) {
        let img = new window.Image();
        img.src = sealParts[i].toDataURL();
        previewSealPartImages.push(img);
      }
      previewCompanySealImgs = [];
      for (let i = 0; i < pageCount; i++) previewCompanySealImgs.push(companySealImg);
    
      let previewPages = document.getElementById('pdfPreviewPages');
      let sealPreviewWArr = [], sealPreviewHArr = [];
      for (let i = 0; i < pageCount; i++) {
        let {w:pagePtW, h:pagePtH, previewW, previewH} = pdfPageSizes[i];
        sealPreviewWArr[i] = (sealPhysicalSizePt / pageCount) * (previewW / pagePtW);
        sealPreviewHArr[i] = sealPhysicalSizePt * (previewH / pagePtH);
      }
      let previewW0 = pdfPageSizes[0].previewW, previewH0 = pdfPageSizes[0].previewH;
      let sealPreviewW0 = sealPreviewWArr[0], sealPreviewH0 = sealPreviewHArr[0];
      const fixedX0 = sealSide === 'right' ? (previewW0 - sealPreviewW0) : 0;
      let defaultCoord0 = {x: fixedX0, y: (previewH0 - sealPreviewH0) / 2, w: sealPreviewW0, h: sealPreviewH0};
let coord0 = manualSealPos[0] && Object.keys(manualSealPos[0]).length ? {...manualSealPos[0], x: fixedX0} : defaultCoord0;
// 同步保存到 manualSealPos，提交读取
manualSealPos[0] = coord0;
let coords = [];
coords[0] = coord0;

      for (let i = 1; i < pageCount; i++) {
        let w0 = previewW0, h0 = previewH0;
        let wi = pdfPageSizes[i].previewW, hi = pdfPageSizes[i].previewH;
        const fixedXi = sealSide === 'right' ? (wi - sealPreviewWArr[i]) : 0;
        let yi = coord0.y * (hi / h0);
        coords[i] = {x: fixedXi, y: yi, w: sealPreviewWArr[i], h: sealPreviewHArr[i]};
      }
    
      for (let i = 0; i < pageCount; i++) {
        let wrap = previewPages.children[i];
        Array.from(wrap.querySelectorAll('.seal-drag')).forEach(x=>x.remove());
        Array.from(wrap.querySelectorAll('.companyseal-drag')).forEach(x=>x.remove());
        let {previewW, previewH} = pdfPageSizes[i];
        let sealPreviewW = sealPreviewWArr[i], sealPreviewH = sealPreviewHArr[i];
        let coord = coords[i];
    
        let partImg = previewSealPartImages[i];
        let dragDiv = document.createElement('div');
        dragDiv.className = 'seal-drag' + ((i===0 && manualSealPos[0] && Object.keys(manualSealPos[0]).length) ? ' selected' : '');
        dragDiv.style.width = sealPreviewW + 'px';
        dragDiv.style.height = sealPreviewH + 'px';
        dragDiv.style.left = coord.x + 'px';
        dragDiv.style.top = coord.y + 'px';
        dragDiv.setAttribute('data-page', i);
        dragDiv.innerHTML = `<img src="${partImg.src}" style="mix-blend-mode: multiply;"><div class="seal-coord-label">${(i===0 && manualSealPos[0] && Object.keys(manualSealPos[0]).length) ? '自定义' : ''}</div>`;
        dragDiv.style.zIndex = "1";
        wrap.appendChild(dragDiv);
    
        if (i === 0) {
          dragDiv.onmousedown = function(e){
            e.preventDefault();
            let startX = e.clientX, startY = e.clientY;
            let moveX = parseFloat(dragDiv.style.left), moveY = parseFloat(dragDiv.style.top);
            dragDiv.classList.add('selected');
            function mousemove(ev){
              let dy = ev.clientY - startY;
              let ny = Math.max(0, Math.min(previewH0-sealPreviewH0, moveY + dy));
              dragDiv.style.left = fixedX0 + 'px';
              dragDiv.style.top = ny + 'px';
              manualSealPos[0] = {x: fixedX0, y: ny, w: sealPreviewW0, h: sealPreviewH0};
              dragDiv.querySelector('.seal-coord-label').textContent = '自定义';
              for (let j = 1; j < pageCount; j++) {
                let h0 = previewH0;
                let wj = pdfPageSizes[j].previewW, hj = pdfPageSizes[j].previewH;
                const fixedXj = sealSide === 'right' ? (wj - sealPreviewWArr[j]) : 0;
                let nyj = ny * (hj / h0);
                let wrapj = previewPages.children[j];
                let sealj = wrapj.querySelector('.seal-drag');
                if (sealj) {
                  sealj.style.left = fixedXj + 'px';
                  sealj.style.top = nyj + 'px';
                }
              }
            }
            function mouseup(){
              document.removeEventListener('mousemove', mousemove);
              document.removeEventListener('mouseup', mouseup);
            }
            document.addEventListener('mousemove', mousemove);
            document.addEventListener('mouseup', mouseup);
          };
          dragDiv.ontouchstart = function(e){
            e.preventDefault();
            let touch = e.touches[0];
            let startX = touch.clientX, startY = touch.clientY;
            let moveX = parseFloat(dragDiv.style.left), moveY = parseFloat(dragDiv.style.top);
            dragDiv.classList.add('selected');
            function touchmove(ev){
              let t = ev.touches[0];
              let dy = t.clientY - startY;
              let ny = Math.max(0, Math.min(previewH0-sealPreviewH0, moveY + dy));
              dragDiv.style.left = fixedX0 + 'px';
              dragDiv.style.top = ny + 'px';
              manualSealPos[0] = {x: fixedX0, y: ny, w: sealPreviewW0, h: sealPreviewH0};
              dragDiv.querySelector('.seal-coord-label').textContent = '自定义';
              for (let j = 1; j < pageCount; j++) {
                let h0 = previewH0;
                let wj = pdfPageSizes[j].previewW, hj = pdfPageSizes[j].previewH;
                const fixedXj = sealSide === 'right' ? (wj - sealPreviewWArr[j]) : 0;
                let nyj = ny * (hj / h0);
                let wrapj = previewPages.children[j];
                let sealj = wrapj.querySelector('.seal-drag');
                if (sealj) {
                  sealj.style.left = fixedXj + 'px';
                  sealj.style.top = nyj + 'px';
                }
              }
            }
            function touchend(){
              document.removeEventListener('touchmove', touchmove);
              document.removeEventListener('touchend', touchend);
            }
            document.addEventListener('touchmove', touchmove, {passive:false});
            document.addEventListener('touchend', touchend);
          };
        }
    
        let companySeal = manualCompanySeals.find(x=>x.page===i);
        let companySealW = Math.min(previewW, previewH) * 0.22;
        let companySealH = companySealW;
        if (companySeal) {
          let companySealDiv = document.createElement('div');
          companySealDiv.className = 'companyseal-drag selected';
          companySealDiv.style.width = companySeal.w + 'px';
          companySealDiv.style.height = companySeal.h + 'px';
          companySealDiv.style.left = companySeal.x + 'px';
          companySealDiv.style.top = companySeal.y + 'px';
          companySealDiv.style.zIndex = "1";
          companySealDiv.setAttribute('data-page', i);
          companySealDiv.innerHTML = `
            <img src="${allCompanySeals[companySeal.idx].url}" style="mix-blend-mode: multiply;">
            <button class="companyseal-del-btn" title="删除本页">×</button>
            <div class="seal-coord-label companyseal-coord-label">公章</div>
          `;
          wrap.appendChild(companySealDiv);
    
          companySealDiv.querySelector('.companyseal-del-btn').onclick = (e)=>{
            e.stopPropagation();
            manualCompanySeals = manualCompanySeals.filter(x=>x.page!==i);
            updatePreviewSeals();
          };
    
          companySealDiv.onmousedown = function(e){
            if(e.target.classList.contains('companyseal-del-btn')) return;
            e.preventDefault();
            let startX = e.clientX, startY = e.clientY;
            let moveX = parseFloat(companySealDiv.style.left), moveY = parseFloat(companySealDiv.style.top);
            function mousemove(ev){
              let dx = ev.clientX - startX, dy = ev.clientY - startY;
              let nx = Math.max(0, Math.min(previewW - companySeal.w, moveX + dx));
              let ny = Math.max(0, Math.min(previewH - companySeal.h, moveY + dy));
              companySealDiv.style.left = nx + 'px';
              companySealDiv.style.top = ny + 'px';
            }
            function mouseup(ev){
              let dx = ev.clientX - startX, dy = ev.clientY - startY;
              let nx = Math.max(0, Math.min(previewW - companySeal.w, moveX + dx));
              let ny = Math.max(0, Math.min(previewH - companySeal.h, moveY + dy));
              companySealDiv.style.left = nx + 'px';
              companySealDiv.style.top = ny + 'px';
              let idx = manualCompanySeals.findIndex(x=>x.page===i);
              if (idx !== -1) manualCompanySeals[idx] = {...companySeal, x: nx, y: ny};
              document.removeEventListener('mousemove', mousemove);
              document.removeEventListener('mouseup', mouseup);
            }
            document.addEventListener('mousemove', mousemove);
            document.addEventListener('mouseup', mouseup);
          };
          companySealDiv.ontouchstart = function(e){
            if(e.target.classList.contains('companyseal-del-btn')) return;
            e.preventDefault();
            let touch = e.touches[0];
            let startX = touch.clientX, startY = touch.clientY;
            let moveX = parseFloat(companySealDiv.style.left), moveY = parseFloat(companySealDiv.style.top);
            function touchmove(ev){
              let t = ev.touches[0];
              let dx = t.clientX - startX, dy = t.clientY - startY;
              let nx = Math.max(0, Math.min(previewW - companySeal.w, moveX + dx));
              let ny = Math.max(0, Math.min(previewH - companySeal.h, moveY + dy));
              companySealDiv.style.left = nx + 'px';
              companySealDiv.style.top = ny + 'px';
            }
            function touchend(ev){
              let t = ev.changedTouches[0];
              let dx = t.clientX - startX, dy = t.clientY - startY;
              let nx = Math.max(0, Math.min(previewW - companySeal.w, moveX + dx));
              let ny = Math.max(0, Math.min(previewH - companySeal.h, moveY + dy));
              companySealDiv.style.left = nx + 'px';
              companySealDiv.style.top = ny + 'px';
              let idx = manualCompanySeals.findIndex(x=>x.page===i);
              if (idx !== -1) manualCompanySeals[idx] = {...companySeal, x: nx, y: ny};
              document.removeEventListener('touchmove', touchmove);
              document.removeEventListener('touchend', touchend);
            }
            document.addEventListener('touchmove', touchmove, {passive:false});
            document.addEventListener('touchend', touchend);
          };
        }
    
        wrap.onclick = function(e){
          if (!e.target.classList.contains('pdf-preview-canvas')) return;
          if (manualCompanySeals.find(x=>x.page===i)) return;
          let cx = e.offsetX, cy = e.offsetY;
          let w = companySealW, h = companySealH;
          if(cx+w>previewW) cx=previewW-w;
          if(cy+h>previewH) cy=previewH-h;
          manualCompanySeals.push({page:i, x:cx, y:cy, w, h, idx: selectedCompanySealIdx});
          updatePreviewSeals();
        };
      }
    }
    
    async function loadPreviewSealImg(url) {
      return new Promise((resolve, reject) => {
        let img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('预览章图片加载失败'));
        img.src = url;
      });
    }
    
    async function convertDocxToPdf(docxFile) {
      const formData = new FormData();
      formData.append('file', docxFile);
      const resp = await fetch('/api/convert-docx-to-pdf.php', { method:'POST', body:formData });
      if (!resp.ok) throw new Error('Word转PDF失败，请联系管理员');
      return await resp.arrayBuffer();
    }
    
    function loadImageFromUrl(url) {
      return new Promise((resolve, reject) => {
        const img = new Image(); img.crossOrigin = "anonymous";
        let timer = setTimeout(()=>{reject(new Error('图片加载超时或无CORS'))},8000);
        img.onload = ()=>{clearTimeout(timer);resolve(img);};
        img.onerror = ()=>{clearTimeout(timer);reject(new Error('图片加载失败或无CORS'))};
        img.src = url;
      });
    }
    
    function canvasToBlob(canvas) {
      return new Promise(r => {
        if (canvas.tagName === 'IMG' || canvas instanceof Image) {
          const c = document.createElement('canvas');
          c.width = canvas.width; c.height = canvas.height;
          c.getContext('2d').drawImage(canvas, 0,0);
          c.toBlob(r, 'image/png');
        } else canvas.toBlob(r, 'image/png');
      });
    }
    
    function applyScanEffect(canvas) {
      const ctx = canvas.getContext('2d');
      const w = canvas.width, h = canvas.height;
      const id = ctx.getImageData(0,0,w,h);
      const d = id.data;
      for(let i=0;i<d.length;i+=4){
        d[i] = Math.min(255, d[i]+3);
        d[i+1] = Math.min(255, d[i+1]+1);
        d[i+2] = Math.min(255, d[i+2]-1);
      }
      ctx.putImageData(id,0,0);
      return canvas;
    }
    
    // 签章后的下载文件名：源文件名 +（已签章）
    function signedFileName(srcName) {
      return srcName.replace(/\.(pdf|docx)$/i, '') + '（已签章）.pdf';
    }

    // 后端返回的是 http://127.0.0.1:6767/... 这类绝对地址，浏览器访问不到，
    // 统一换成与 sign_api.php 同目录的相对地址，保证同源
    function resolveSignedUrl(url) {
      const name = String(url || '').split('/').pop();
      return name ? 'public_out/' + name : url;
    }

    // 用 blob 下载，保证 download 文件名生效
    async function downloadPdf(url, filename) {
      try {
        const resp = await fetch(url);
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        const blob = await resp.blob();
        const objUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = objUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(objUrl), 10000);
      } catch (err) {
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
    }

    // 盖完章后，在上传文件的右侧预览区里直接显示最终 PDF
    async function showSignedPdfInPreview(url, filename) {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error('查看签章结果失败：HTTP ' + resp.status);
      const buf = await resp.arrayBuffer();
      await previewPdf(new Uint8Array(buf).buffer, filename, true);
      document.getElementById('pdfPreviewTitle').textContent =
        `签章结果（${filename}，${previewPdfDoc.numPages}页）`;
      document.getElementById('pdfPreviewPanel').scrollIntoView({ block: 'nearest' });
    }

    // “电子签章”小框开关：骑缝章、公章各一个，勾选后对应印章旁才会绘制签章信息
    const badgeCheckboxes = (function () {
      function make(id, text) {
        let cb = document.getElementById(id);
        if (cb) return cb;
        const wrap = document.createElement('label');
        wrap.style.cssText = 'display:flex;align-items:center;gap:6px;margin:6px 0;font-size:14px;cursor:pointer;';
        cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.id = id;
        wrap.appendChild(cb);
        wrap.appendChild(document.createTextNode(text));
        const startBtn = document.getElementById('startBtn');
        startBtn.parentNode.insertBefore(wrap, startBtn);
        return cb;
      }
      return {
        seam: make('withBadgeSeam', '骑缝章旁显示电子签章信息'),
        company: make('withBadgeCompany', '公章旁显示电子签章信息')
      };
    })();

    document.getElementById('startBtn').onclick = async function () {
      const pdfFile = selectedPdfFile;
      const fileType = selectedPdfFileType;
      let allSeals = [...localMakeSeals, ...sealList, ...customSeals];
      let allCompanySeals = [...localMakeSeals, ...companySealList, ...customCompanySeals];
      const progress = document.getElementById('progress');
      const result = document.getElementById('result');
      result.innerHTML = ""; progress.textContent = "";
    
      if (!pdfFile) {
        alert('请上传PDF或Word(docx)文件！');
        return;
      }
      if (!allSeals[selectedSealIdx]?.url) {
    alert('请选择有效的骑缝章！');
    return;
}

const sealData = [];
if (!previewPdfDoc) {
  alert('PDF 还没预览完成，请稍候再试');
  return;
}
const pageCount = previewPdfDoc.numPages;

const base = manualSealPos[0];
if (!base || !base.w || !base.h) {
  alert('骑缝章位置还没准备好，请重新上传 PDF 或拖动一次印章');
  return;
}
const imgUrl = allSeals[selectedSealIdx].url;
const firstPageInfo = pdfPageSizes[0];
const scaleX = firstPageInfo.w / firstPageInfo.previewW;
const scaleY = firstPageInfo.h / firstPageInfo.previewH;
// 骑缝章：只传一条“整章”矩形，后端按页数横向切成 N 条，
// 每页贴同一侧的同一条，叠起来才是完整的章
sealData.push({
  isQifeng: true,
  type: "seam",
  imgUrl: imgUrl,
  x: base.x * scaleX,
  y: base.y * scaleY,
  w: base.w * scaleX * pageCount,
  h: base.h * scaleY,
  withBadge: badgeCheckboxes.seam.checked
});

// ========= 下面你的公章代码不动 =========
for (const cs of manualCompanySeals) {
  const pInfo = pdfPageSizes[cs.page];


  // PDF原始尺寸
  const pdfW = pInfo.w;
  const pdfH = pInfo.h;

  // 预览尺寸
  const previewW = pInfo.previewW;
  const previewH = pInfo.previewH;

  // 印章预览尺寸
  const sealPreviewW = cs.w;
  const sealPreviewH = cs.h;

  // 印章原始图片尺寸，用于按真实像素比例贴到PDF
  const sealImg = await loadPreviewSealImg(allCompanySeals[cs.idx].url);
  const sealImgW = sealImg.naturalWidth || sealImg.width;
  const sealImgH = sealImg.naturalHeight || sealImg.height;

  // 计算印章在PDF中的目标尺寸：保持原图比例
  const pdfSealW = (sealPreviewW / previewW) * pdfW;
  const pdfSealH = (sealPreviewH / previewH) * pdfH;

  // 取较大者作为基准，避免拉伸变形
  const scaleFit = Math.max(pdfSealW / sealImgW, pdfSealH / sealImgH);
  const finalW = sealImgW * scaleFit;
  const finalH = sealImgH * scaleFit;

  // 印章中心点在预览中的相对位置
  const centerXPreview = cs.x + cs.w / 2;
  const centerYPreview = cs.y + cs.h / 2;

  // 转成PDF中心点
  const centerXPdf = (centerXPreview / previewW) * pdfW;
  const centerYPdf = (centerYPreview / previewH) * pdfH;

  // PDF坐标：左上角为原点传给Python，Python内部会做Y翻转
  const pdfX = centerXPdf - finalW / 2;
  const pdfY = centerYPdf - finalH / 2;

  const imgUrl = allCompanySeals[cs.idx].url;

  sealData.push({
    page: cs.page + 1,
    x: pdfX,
    y: pdfY,
    w: finalW,
    h: finalH,
    imgUrl: imgUrl,
    type: "company",
    withBadge: badgeCheckboxes.company.checked
  });
}


    
      console.log("发给后端 sealData：", JSON.stringify(sealData, null, 2));
    
      progress.textContent = "正在提交后端盖章+数字签名...";
      try {
        let uploadFile = pdfFile;
        if (fileType === "docx") {
          progress.textContent = "Word转PDF中...";
          const buf = await convertDocxToPdf(pdfFile);
          uploadFile = new File([buf], pdfFile.name.replace(/\.docx$/i, ".pdf"), { type: "application/pdf" });
        }
    
        const formData = new FormData();
    formData.append("pdf", uploadFile);
    // 过滤掉 x/y 为空的无效印章
    const validSeals = sealData.filter(s => 
      s.x != null && s.y != null && s.w != null && s.h != null
      && Number(s.w) > 0 && Number(s.h) > 0
    );
    
    formData.append("seals", JSON.stringify(validSeals));
    
    
        const res = await fetch("sign_api.php", {
          method: "POST",
          body: formData
        });
        const ret = await res.json();
        if (ret.code !== 200) {
          throw new Error((ret.msg || '处理失败')
            + (ret.log ? "\n" + ret.log : "")
            + (ret.detail ? "\n" + JSON.stringify(ret.detail) : ""));
        }
    
        progress.textContent = "";
        const downloadName = signedFileName(pdfFile.name);
        const signedUrl = resolveSignedUrl(ret.pdf_url);
        result.innerHTML = "";
        const okDiv = document.createElement('div');
        okDiv.style.cssText = 'color:green;font-weight:bold;';
        okDiv.textContent = '✅ 已盖章并添加防篡改数字签名！';
        const dlBtn = document.createElement('button');
        dlBtn.type = 'button';
        dlBtn.style.cssText = 'display:block;margin:10px 0;padding:10px;background:#28a745;'
          + 'color:#fff;border:0;border-radius:6px;width:100%;cursor:pointer;';
        dlBtn.textContent = '下载 ' + downloadName;
        dlBtn.onclick = () => downloadPdf(signedUrl, downloadName);
        result.appendChild(okDiv);
        result.appendChild(dlBtn);
        // 在右侧“上传文件预览区”里直接显示签章后的 PDF
        showSignedPdfInPreview(signedUrl, downloadName).catch(e => {
          console.warn('预览签章结果失败：', e);
          okDiv.textContent = '✅ 已盖章并添加防篡改数字签名！（结果预览加载失败，可直接下载）';
        });
      } catch (e) {
        progress.textContent = "";
        result.innerHTML = "";
        const errDiv = document.createElement('div');
        errDiv.style.color = 'red';
        errDiv.style.whiteSpace = 'pre-wrap';
        errDiv.textContent = '失败：' + e.message;
        result.appendChild(errDiv);
        console.error(e);
      }
    };
    
    
    async function getImageBinary(url) {
      if (url.startsWith("data:image/png;base64,")) {
        const cleanStr = url.replace(/\s/g, "");
        const base64Str = cleanStr.split(',')[1];
        const binary = atob(base64Str);
        const arr = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) arr[i] = binary.charCodeAt(i);
        return arr;
      }
      const img = await loadImageFromUrl(url);
      const canvas = document.createElement("canvas");
      canvas.width = img.width; canvas.height = img.height;
      canvas.getContext('2d').drawImage(img,0,0);
      return new Promise(res=>canvas.toBlob(b=>b.arrayBuffer().then(buf=>res(new Uint8Array(buf)))));
    }
