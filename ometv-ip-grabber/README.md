# OmeTV IP Grabber

**[Install](https://raw.githubusercontent.com/sobakintech/userscripts/main/ometv-ip-grabber/ometv-ip-grabber.user.js)** ([how to](../README.md#installing))

Shows the IP address of the stranger you're matched with on [ome.tv](https://ome.tv), along with their location and ISP. It appears next to the country flag on the "Connection established." line. Click the IP to copy it.

## How it works

ome.tv connects you to the stranger directly, so your browser already receives their IP address. The script reads it and adds it to the chat. The location and ISP come from [ipwho.is](https://ipwho.is), so each IP is sent there to look it up. If that service is unavailable or limits you, you only see the IP.
