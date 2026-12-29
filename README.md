# Userscripts

Small scripts that fix or add things on websites I use.

| Script | What it does | |
| --- | --- | --- |
| Gmail middle click | Middle click an email in the list to open it in a new background tab. | [Install](https://raw.githubusercontent.com/sobakintech/userscripts/main/gmail-middle-click.user.js) |
| YouTube saved indicator | Fills in the Save button when the video is already in one of your playlists. | [Install](https://raw.githubusercontent.com/sobakintech/userscripts/main/youtube-saved-indicator.user.js) |
| [OmeTV Virtual Camera Unblock](#ometv-virtual-camera-unblock) | Lets you use OBS and other virtual cameras on ome.tv. | [Install](https://raw.githubusercontent.com/sobakintech/userscripts/main/ometv-unblock.user.js) |
| [OmeTV IP Grabber](#ometv-ip-grabber) | Shows a stranger's IP address, location and ISP in the ome.tv chat. | [Install](https://raw.githubusercontent.com/sobakintech/userscripts/main/ometv-ip-grabber.user.js) |

## Installing

1. Get a userscript manager. On Chrome and Brave use [Tampermonkey](https://www.tampermonkey.net/). On [Edge](https://microsoftedge.microsoft.com/addons/detail/eeagobfjdenkkddmbclomhiblgggliao) and [Firefox](https://addons.mozilla.org/firefox/addon/violentmonkey/), Violentmonkey works too.
2. Click **Install** next to a script above and confirm in the page that opens.

Updates arrive automatically.

## OmeTV Virtual Camera Unblock

Works with OBS Virtual Camera, DroidCam, NVIDIA Broadcast, XSplit, Snap Camera, ManyCam and most others. Your devices keep their real names.

> [!WARNING]
> **Never click Start while your virtual camera is off**, for example when OBS shows its placeholder (the OBS logo on dark blue with a crossed-out camera). ome.tv treats that picture as fake and **instantly bans your account**. Start the virtual camera and check that it shows a live image before you connect.

## OmeTV IP Grabber

The IP appears next to the country flag on the "Connection established." line. Click it to copy it. The location and ISP come from [ipwho.is](https://ipwho.is), so each IP is sent there to look it up.

## Disclaimer

These scripts come as they are, with no warranty, and you use them at your own risk. I'm not responsible for anything that happens to your accounts, including bans.
