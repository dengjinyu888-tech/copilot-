@echo off
chcp 65001 >nul
echo ============================================
echo   渠道拜访副驾 - 本地启动
echo ============================================
echo.

echo [1/2] 启动后端 (端口 3001)...
start "拜访副驾-后端(勿关)" cmd /k "cd /d %~dp0backend && node server.js"

timeout /t 2 /nobreak >nul

echo [2/2] 启动前端 (端口 5174, 开放局域网)...
start "拜访副驾-前端(勿关)" cmd /k "cd /d %~dp0frontend && npm run dev -- --port 5174 --host"

echo.
echo ============================================
echo   启动完成！两个黑窗口请保持打开、电脑别息屏
echo.
echo   本机访问 : http://localhost:5174
echo   手机访问 : 看"前端"窗口里 Network: 那一行
echo             (同一 WiFi, 形如 http://192.168.x.x:5174)
echo ============================================
echo.
pause
