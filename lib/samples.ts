import type { InputKind, Language } from "./types";

export interface Sample {
  id: string;
  label: string;
  inputKind: InputKind;
  language?: Language;
  filename?: string;
  description: string;
  payload: string;
}

export const SAMPLES: Sample[] = [
  {
    id: "py-flask",
    label: "Python · Flask 多漏洞接口",
    inputKind: "code",
    language: "python",
    filename: "app.py",
    description: "含 SQL 注入、命令注入、路径遍历、IDOR、硬编码密钥",
    payload: `from flask import Flask, request, send_file
import sqlite3, os, subprocess

app = Flask(__name__)
DB_PASSWORD = "Sup3rS3cret!2024"      # 硬编码凭证
app.config["DEBUG"] = True            # 生产开启调试

@app.route("/user")
def get_user():
    uid = request.args.get("id")
    conn = sqlite3.connect("app.db")
    # 字符串拼接，存在 SQL 注入
    rows = conn.execute(f"SELECT * FROM users WHERE id = {uid}").fetchall()
    return str(rows)

@app.route("/ping")
def ping():
    host = request.args.get("host")
    # shell=True + 用户输入，命令注入
    out = subprocess.run("ping -c 1 " + host, shell=True, capture_output=True)
    return out.stdout

@app.route("/download")
def download():
    name = request.args.get("file")
    # 路径未校验，路径遍历
    return send_file(os.path.join("/var/data", name))

@app.route("/order")
def order():
    # 直接用用户传入 id 查订单，未校验归属（IDOR）
    oid = request.args.get("order_id")
    return query("SELECT * FROM orders WHERE id = " + oid)

if __name__ == "__main__":
    app.run(host="0.0.0.0", debug=True)
`,
  },
  {
    id: "js-node",
    label: "JavaScript · Node/Express 前后端",
    inputKind: "code",
    language: "javascript",
    filename: "server.js",
    description: "含 DOM XSS、命令执行、SSRF、开放重定向",
    payload: `const express = require("express");
const { exec } = require("child_process");
const axios = require("axios");
const app = express();

app.get("/search", (req, res) => {
  const q = req.query.q;
  // 直接拼接进 HTML，反射型 XSS
  res.send("<div>结果：" + q + "</div>");
});

app.get("/render", (req, res) => {
  // DOM XSS：innerHTML 写入用户输入
  const html = "<script>document.getElementById('x').innerHTML = location.hash<\\/script>";
  res.send(html);
});

app.get("/exec", (req, res) => {
  // 命令注入
  exec("convert " + req.query.file + " out.png", (e, stdout) => res.send(stdout));
});

app.get("/fetch", (req, res) => {
  // SSRF：服务端请求用户提供的 URL
  axios.get(req.query.url).then(r => res.send(r.data));
});

app.get("/go", (req, res) => {
  // 开放重定向
  res.redirect(req.query.next);
});

const API_KEY = "sk_live_5f8a9c2e7b1d4a6f";  // 硬编码密钥
app.listen(3000);
`,
  },
  {
    id: "java-jdbc",
    label: "Java · JDBC + 反序列化",
    inputKind: "code",
    language: "java",
    filename: "UserDao.java",
    description: "含 SQL 注入、命令执行、不安全反序列化、弱哈希",
    payload: `import java.sql.*;
import java.io.*;
import java.security.MessageDigest;

public class UserDao {
    public ResultSet getUser(Connection conn, String id) throws Exception {
        Statement st = conn.createStatement();
        // 字符串拼接 SQL，注入风险
        return st.executeQuery("SELECT * FROM users WHERE id = " + id);
    }

    public void runCmd(String name) throws Exception {
        // 命令注入
        Runtime.getRuntime().exec("cmd /c lookup " + name);
    }

    public Object load(InputStream in) throws Exception {
        // 不安全反序列化
        ObjectInputStream ois = new ObjectInputStream(in);
        return ois.readObject();
    }

    public String hash(String pwd) throws Exception {
        // 弱哈希用于口令
        MessageDigest md = MessageDigest.getInstance("MD5");
        return new String(md.digest(pwd.getBytes()));
    }
}
`,
  },
  {
    id: "php-classic",
    label: "PHP · 经典 Web 漏洞",
    inputKind: "code",
    language: "php",
    filename: "index.php",
    description: "含 SQL 注入、XSS、命令执行、文件包含",
    payload: `<?php
$conn = mysqli_connect("localhost", "root", "root", "shop");

// SQL 注入：超全局变量直接进查询
$id = $_GET['id'];
$res = mysqli_query($conn, "SELECT * FROM products WHERE id = $id");

// 反射型 XSS
echo "<h1>欢迎 " . $_GET['name'] . "</h1>";

// 命令执行
system("tar -czf backup.tar " . $_POST['dir']);

// 文件包含 / 路径遍历
include($_GET['page'] . ".php");
?>
`,
  },
  {
    id: "net-http",
    label: "网络目标 · HTTP 站点 + 参数",
    inputKind: "network",
    description: "明文 HTTP、IDOR 参数面、安全头缺失",
    payload: "http://demo.testfire.example/account?order_id=10023&q=test",
  },
  {
    id: "net-ports",
    label: "网络目标 · 主机端口扫描",
    inputKind: "network",
    description: "显式端口含 Redis/MongoDB 等高危服务",
    payload: "192.0.2.45 6379,27017,3306,8080,22",
  },
];
