import express from 'express';
import cors from 'cors';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/test', (req, res) => {
  res.json({ message: 'Hello' });
});

app.listen(3002, () => {
  console.log('Test server running on port 3002');
});

// Keep the process alive
setTimeout(() => {
  console.log('Test server still running...');
}, 2000);
