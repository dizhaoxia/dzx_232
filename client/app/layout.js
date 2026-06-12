import './globals.css';

export const metadata = {
  title: '在线客服系统',
  description: '专业的在线客服系统 - 访客端与客服端',
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
