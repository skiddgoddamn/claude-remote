@echo off
title Claude Remote
pushd "%~dp0"
node --env-file=.env remote.mjs
popd
echo.
echo Stopped. Press any key.
pause >nul
