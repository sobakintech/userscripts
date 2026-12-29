# OmeTV IP Grabber

Shows the IP address of the stranger you're matched with on [ome.tv](https://ome.tv), along with their location and ISP. It appears next to the country flag on the "Connection established." line. Click the IP to copy it.

## Install

1. Get a userscript manager, such as [Tampermonkey](https://www.tampermonkey.net/).
2. [Install the script](https://raw.githubusercontent.com/sobakintech/userscripts/main/ometv-ip-grabber/ometv-ip-grabber.user.js) and confirm in the page that opens.

Updates arrive automatically. If something breaks, [open an issue](https://github.com/sobakintech/userscripts/issues).

## How it works

ome.tv connects you to the stranger directly, so your browser already receives their IP address. The script reads it and adds it to the chat. The location and ISP come from [ipwho.is](https://ipwho.is), so each IP is sent there to look it up. If that service is unavailable or limits you, you only see the IP.

## Disclaimer

Use it at your own risk. I'm not responsible for anything that happens to your account, including bans.
