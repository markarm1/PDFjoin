// Initialize PDFLib
let PDFDocument;

console.log('PDFjoin: Script loaded');

try {
    if (typeof PDFLib === 'undefined') {
        console.error('PDFLib is not defined! Check CDN.');
    } else {
        PDFDocument = PDFLib.PDFDocument;
        console.log('PDFLib initialized');
    }
} catch (e) {
    console.error('Init error:', e);
}

const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const fileList = document.getElementById('file-list');
const fileListContainer = document.getElementById('file-list-container');
const mergeBtn = document.getElementById('merge-btn');
const clearBtn = document.getElementById('clear-btn');
const status = document.getElementById('status');
const filenameInput = document.getElementById('filename-input');

let selectedFiles = [];

// Drag and drop handlers
dropZone.addEventListener('click', () => fileInput.click());

dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
});

dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('drag-over');
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    handleFiles(e.dataTransfer.files);
});

fileInput.addEventListener('change', (e) => {
    handleFiles(e.target.files);
});

function handleFiles(files) {
    const newFiles = Array.from(files).filter(file => file.type === 'application/pdf');

    if (newFiles.length < files.length) {
        showStatus('Some files were skipped. Only PDF files are allowed.', 'error');
    }

    selectedFiles = [...selectedFiles, ...newFiles];
    updateFileList();
}

function updateFileList() {
    fileList.innerHTML = '';

    if (selectedFiles.length === 0) {
        fileListContainer.classList.add('hidden');
        return;
    }

    fileListContainer.classList.remove('hidden');

    selectedFiles.forEach((file, index) => {
        const li = document.createElement('li');
        li.className = 'file-item';
        li.innerHTML = `
            <span class="file-name" title="${file.name}">${file.name}</span>
            <button class="remove-btn" onclick="removeFile(${index})">&times;</button>
        `;
        fileList.appendChild(li);
    });
}

window.removeFile = (index) => {
    selectedFiles.splice(index, 1);
    updateFileList();
};

clearBtn.addEventListener('click', () => {
    selectedFiles = [];
    updateFileList();
    status.textContent = '';
});

mergeBtn.addEventListener('click', async () => {
    if (selectedFiles.length < 2) {
        showStatus('Please select at least two PDF files to merge.', 'error');
        return;
    }

    try {
        showStatus('Merging PDFs...', 'info');
        mergeBtn.disabled = true;

        console.log(`Starting merge of ${selectedFiles.length} files...`);
        if (!PDFDocument) {
            throw new Error('PDFLib not loaded properly. See console logs.');
        }

        const mergedPdf = await PDFDocument.create();
        console.log('New PDF document created');

        for (const [index, file] of selectedFiles.entries()) {
            console.log(`Processing file ${index + 1}: ${file.name}`);
            const arrayBuffer = await file.arrayBuffer();
            console.log(`- Read arrayBuffer (${arrayBuffer.byteLength} bytes)`);
            const pdf = await PDFDocument.load(arrayBuffer);
            console.log(`- Loaded PDF into PDFLib`);
            const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
            console.log(`- Copied ${copiedPages.length} pages`);
            copiedPages.forEach((page) => mergedPdf.addPage(page));
            console.log(`- Added pages to merged document`);
        }

        console.log('Saving merged PDF...');
        const pdfBytes = await mergedPdf.save();
        console.log(`Saved bytes: ${pdfBytes.length}`);
        const customName = filenameInput.value.trim() || 'merged';
        console.log(`Triggering download for: ${customName}.pdf`);
        download(pdfBytes, `${customName}.pdf`, "application/pdf");

        showStatus('Success! Your PDFs have been merged.', 'success');
    } catch (err) {
        console.error(err);
        showStatus('Error merging PDFs: ' + err.message, 'error');
    } finally {
        mergeBtn.disabled = false;
    }
});

function showStatus(message, type) {
    status.textContent = message;
    status.style.color = type === 'error' ? '#ef4444' : (type === 'success' ? '#10b981' : '#94a3b8');
}

function download(data, filename, type) {
    try {
        console.log(`Preparing download for ${filename}...`);
        const file = new Blob([data], { type: type });
        const url = URL.createObjectURL(file);

        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        a.style.display = 'none';
        document.body.appendChild(a);

        console.log('Clicking download link...');
        a.click();

        // Small delay before cleanup to ensure trigger
        setTimeout(() => {
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
            console.log('Cleanup completed');
        }, 500);

        showStatus('Download triggered successfully!', 'success');
    } catch (e) {
        console.error('Download failure:', e);
        showStatus('Download failed. Check console.', 'error');
    }
}
