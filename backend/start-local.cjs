// Only for the local development, never launch a database in production.
require("dotenv").config();
const fs = require("node:fs");
const net = require("node:net");
const {spawn} = require("node:child_process");
const url = new URL(process.env.MONGODB_URI);
if (process.env.NODE_ENV==="production" || url.hostname!=="127.0.0.1" ||
    url.port!=="27017" || !fs.existsSync(".data/mongod.exe")) {
  require("./dist/server");
} else {
  const socket=net.connect(27017,"127.0.0.1");
  socket.once("connect",()=>{socket.end();require("./dist/server");});
  socket.once("error",error=>{
    if (error.code!=="ECONNREFUSED") throw error;
    fs.mkdirSync(".data/mongo",{recursive:true});
    const db=spawn(".data/mongod.exe",["--bind_ip","127.0.0.1","--dbpath",".data/mongo",
      "--logpath",".data/mongo.log","--logappend"],{windowsHide:true,detached:true,stdio:"ignore"});
    db.unref();
    require("./dist/server");
  });
}
