import type { Metadata } from "next";
import { Inter } from "next/font/google"; // 1. 导入 Inter 字体
import "./globals.css";

// 2. 配置 Inter 字体
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter", // 3. 定义 CSS 变量
});

export const metadata: Metadata = {
  title: "智能数据分析助手",
  description: "一个由 AI 驱动的对话式数据分析应用",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      {/* 4. 将字体应用到 body */}
      <body className={`${inter.variable} font-sans antialiased`}>
        {children}
      </body>
    </html>
  );
}
