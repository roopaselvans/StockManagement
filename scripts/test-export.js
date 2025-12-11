const fs = require('fs');
const { Readable } = require('stream');

const API_URL = 'http://localhost:3000/api';

async function testExport() {
    try {
        // console.log('1. Logging in...');
        // const loginRes = await fetch(`${API_URL}/auth/login`, {
        //     method: 'POST',
        //     headers: { 'Content-Type': 'application/json' },
        //     body: JSON.stringify({ username: 'admin', password: 'password123' })
        // });

        // if (!loginRes.ok) {
        //     const err = await loginRes.text();
        //     throw new Error(`Login failed: ${loginRes.status} ${err}`);
        // }

        // const loginData = await loginRes.json();
        // const token = loginData.token;
        // console.log('Login successful. Token obtained.');

        const headers = {}; // Authorization bypassed

        // Test CSV
        console.log('2. Testing CSV Export (Purchase Value)...');
        const csvRes = await fetch(`${API_URL}/reports/purchase-value?format=csv`, { headers });

        if (!csvRes.ok) {
            const err = await csvRes.text();
            throw new Error(`CSV Export failed: ${csvRes.status} ${err}`);
        }

        const csvPath = 'test_output.csv';
        const csvFileStream = fs.createWriteStream(csvPath);
        // Node 18+ fetch returns a Web Stream body. Convert to Node stream.
        // Or just iterate.
        // Readable.fromWeb(csvRes.body) is available in newer Node.
        const nodeStream = Readable.fromWeb(csvRes.body);
        nodeStream.pipe(csvFileStream);

        await new Promise((resolve, reject) => {
            csvFileStream.on('finish', resolve);
            csvFileStream.on('error', reject);
        });

        const csvStats = fs.statSync(csvPath);
        console.log(`CSV Export finished. Size: ${csvStats.size} bytes`);
        console.log('CSV Headers:', csvRes.headers.get('content-disposition'));

        // Test PDF
        console.log('3. Testing PDF Export (Purchase Value)...');
        const pdfRes = await fetch(`${API_URL}/reports/purchase-value?format=pdf`, { headers });

        if (!pdfRes.ok) {
            const err = await pdfRes.text();
            throw new Error(`PDF Export failed: ${pdfRes.status} ${err}`);
        }

        const pdfPath = 'test_output.pdf';
        const pdfFileStream = fs.createWriteStream(pdfPath);
        const pdfNodeStream = Readable.fromWeb(pdfRes.body);
        pdfNodeStream.pipe(pdfFileStream);

        await new Promise((resolve, reject) => {
            pdfFileStream.on('finish', resolve);
            pdfFileStream.on('error', reject);
        });

        const pdfStats = fs.statSync(pdfPath);
        console.log(`PDF Export finished. Size: ${pdfStats.size} bytes`);
        console.log('PDF Headers:', pdfRes.headers.get('content-disposition'));

    } catch (error) {
        console.error('Test failed:', error.message);
    }
}

testExport();
