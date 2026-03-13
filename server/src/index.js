// Card 后端服务核心入口文件
// 适配 Node.js 25.8.0 版本
const http = require('http');

// 配置服务端口
const PORT = 3000;

// 创建 HTTP 服务
const server = http.createServer((req, res) => {
  // 设置响应头（解决跨域+指定内容格式）
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  
  // 响应内容
  res.end(`
✅ Card 后端服务启动成功！
🔧 Node.js 版本：${process.version}
🌐 访问地址：http://localhost:${PORT}
  `);
});

// 启动服务并监听端口
server.listen(PORT, () => {
  console.log(`🚀 后端服务已启动，端口：${PORT}`);
  console.log(`🔗 可访问：http://localhost:${PORT}`);
});

// 捕获服务启动错误
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`❌ 端口 ${PORT} 已被占用，请更换端口后重试`);
  } else {
    console.error('❌ 服务启动失败：', err.message);
  }
});
