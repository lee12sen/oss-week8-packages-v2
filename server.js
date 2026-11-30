const express = require('express');
const { greet } = require('./index');
const { version } = require('./package.json');

const app = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => res.send(greet(req.query.name)));
app.get('/health', (req, res) => res.json({ status: 'ok', version }));

app.listen(PORT, () => console.log(`Server listening on ${PORT}`));