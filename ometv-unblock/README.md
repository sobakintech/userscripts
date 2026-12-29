# OmeTV Virtual Camera Unblock

Lets you use OBS and other virtual cameras on [ome.tv](https://ome.tv), which normally blocks them. Your devices keep their real names.

Works with OBS Virtual Camera, DroidCam, NVIDIA Broadcast, XSplit, Snap Camera, ManyCam and most others.

> [!WARNING]
> **Never click Start while your virtual camera is off**, for example when OBS shows its placeholder (the OBS logo on dark blue with a crossed-out camera). ome.tv treats that picture as fake and **instantly bans your account**. Start the virtual camera and check that it shows a live image before you connect.

## Install

1. Get a userscript manager, such as [Tampermonkey](https://www.tampermonkey.net/).
2. [Install the script](https://raw.githubusercontent.com/sobakintech/userscripts/main/ometv-unblock/ometv-unblock.user.js) and confirm in the page that opens.

Updates arrive automatically. If something breaks, [open an issue](https://github.com/sobakintech/userscripts/issues).

## How it works

ome.tv checks camera names in your browser against a list of known virtual cameras. The script makes that check pass for every camera. ManyCam has a second check of its own, so for that one the script also changes the name ome.tv sees while the camera is running.

## Disclaimer

Use it at your own risk. I'm not responsible for anything that happens to your account, including bans.
