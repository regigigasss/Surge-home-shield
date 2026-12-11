# Surge Home Shield

Panels and a profile for [Surge](https://nssurge.com) on iOS that use PacketStream.

## Install the panels
In Surge, go to **Modules → Install New Module** and paste:

```
https://raw.githubusercontent.com/regigigasss/Surge-home-shield/main/HomeShield.sgmodule
```

| Panel | Shows | Tap it to |
|---|---|---|
| Exit IP | The IP and country websites see, plus a leak warning | Check again |
| PacketStream | Whether the "Everything Else" switch is on | Turn it on or off |
| Network Guard | Warnings about fake hotspots or a changed router on your Wi-Fi | Trust the current network |
| PacketStream Usage | Data used and the approximate cost | Refresh |
| DNS | Speed, and whether lookups are encrypted | Clear the DNS cache |

You can change the module's settings (GROUP, PROXY, RATE) in Surge after installing it.

## Profile
`PacketStream.conf` is a starting profile. Copy it into Surge and replace `YOUR_USERNAME` / `YOUR_PROXY_PASSWORD` **on your phone only**. Never commit real credentials to this repo, because it is public.
