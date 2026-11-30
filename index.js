function greet(name = 'world') {
  return `Hello, ${name}!`;
}

function add(a, b) {
  return Number(a) + Number(b);
}

module.exports = { greet, add };