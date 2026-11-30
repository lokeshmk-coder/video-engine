# OFFPAGEMEDIA — Backup Plan for Sole-Copy Final Videos

Date: 2026-11-15.

## Status

| Item | State |
|---|---|
| Videos in scope | 60 final videos, 3,577,198,136 bytes (3.41 GiB / 3.58 GB) |
| Checksums and manifest | **Done.** SHA-256 for all 60, self-verified against the files on disk |
| Backup destination | **Not chosen.** No external drive is connected; see options below |
| Files copied | **0** |
| Files verified as backed up | **0 of 60** |
| Uploaded anywhere | No |

**No video is backed up.** Every row in the manifest reads `NOT_BACKED_UP` and stays that way until a copy has been made and its checksum matches.

Nothing was deleted, moved, renamed, modified or committed. The 60 videos are not in git and will not be added to it.

## What is in scope

The 60 final videos for which no byte-identical copy was found anywhere else on this machine (`OFFPAGEMEDIA_MEDIA_ARCHIVE_INVENTORY.md`, section 3). They cover:

| Group | Files | Size (MB) |
|---|---|---|
| `space-shorts/out/` rig v1 Shorts and compilations | 41 | 792 |
| `space-shorts/out/` phone and Hidden Tech finals (rig v2, doodle) | 8 | 1,810 |
| `space-shorts` ocean and 2D finals | 6 | 231 |
| `music-videos/*/out/` | 5 | 578 |

The largest single file is `phone-02-long_final.mp4` at 1,064 MB. The manifest has exact bytes per file.

Out of scope: the 8 finals that already have identical copies in the `videos` folder beside the repository, previews and superseded renders, subtitles, thumbnails and the music masters (originals exist in the separate `musical` project in the user profile).

## Files prepared

| File | Purpose |
|---|---|
| `media-backup/sole-copy-finals.sha256` | One line per video: SHA-256 and path relative to the repository root. Standard format; `sha256sum -c media-backup/sole-copy-finals.sha256` re-checks the originals from the repository root. |
| `media-backup/sole-copy-finals.csv` | Manifest: path, bytes, duration, frame size, modified time, SHA-256, backup status |
| `media-backup/backup-sole-copies.mjs` | Copy-and-verify tool. **Not run.** |

## Destination options

What is available on this machine, checked today:

| Option | Available now | Fit | Notes |
|---|---|---|---|
| External USB drive or stick | No drive connected | Needs 4 GB free; an 8 GB or larger stick is comfortable | Any file system works: the largest file is 1.06 GB, under FAT32's 4 GB limit. The simplest and fully local option. |
| OneDrive | The OneDrive client is running, with a folder at `%USERPROFILE%\OneDrive` | Needs 3.6 GB of cloud quota | I did not check your quota or account. The free tier is 5 GB, so this fits only if the account is nearly empty or paid. Copying into the synced folder uploads the files to Microsoft's servers. It also needs 3.6 GB of local disk during the copy (39.8 GB is free); OneDrive can then free the local copies. |
| Google Drive | No desktop client installed | 15 GB on the free tier | Would be a manual browser upload, or needs the desktop client installed first |
| Another folder on `C:` | Yes | Fits | **Not a backup.** Same SSD as the originals. Not recommended. |

**Recommendation:** an external USB drive or stick as the primary copy, because it is local, quick and needs no account. A cloud copy as a second location is worth having, since it also covers theft or loss of the laptop and the drive together. Which one, and whether to use a cloud service at all, is your decision. **Nothing is uploaded without your approval.**

A second local copy of this size would also fit on the external drive you would need for the full 131 GB repository backup, if you get one later.

## Procedure once you choose a destination

From the repository root. `<destination>` is the drive or folder, for example `F:\` or `%USERPROFILE%\OneDrive\Backups`.

| Step | Command | What it does |
|---|---|---|
| 1 | `node media-backup/backup-sole-copies.mjs plan <destination>` | Lists what would be copied and checks free space. Writes nothing. |
| 2 | `node media-backup/backup-sole-copies.mjs copy <destination>` | Re-checks each original against the manifest, copies it, then hashes the copy |
| 3 | `node media-backup/backup-sole-copies.mjs verify <destination>` | Re-hashes every copy independently. Run again after a cloud sync finishes, or on another day. |

Copies go to `<destination>\offpage-sole-copy-finals-20261115\`, keeping the same relative paths, with the checksum file alongside.

Rules built into the tool:

- Originals are only read.
- An existing file at the destination is never overwritten; it is verified instead.
- A destination inside the repository is refused.
- A copy is refused if the destination lacks space.
- If an original no longer matches the manifest, it is reported and not copied.

## What "backed up" means

A video is marked backed up only when all of these are true:

1. The file exists at the destination.
2. Its SHA-256, computed from the destination copy, equals the value in `sole-copy-finals.sha256`.
3. For a cloud folder, the sync client reports the file as uploaded. The tool cannot see this; for OneDrive it is the green tick on the file. Until then the copy is still only on this SSD.

The tool writes `backup-status.json` and `backup-status.csv` at the destination with a per-file result of `VERIFIED`, `MISSING`, `MISMATCH` or `ERROR`. Only after a run reports 60 of 60 `VERIFIED` will I update the manifest's status column and this document.

## Time and space

Copying 3.6 GB takes a few minutes to a USB 3 drive and longer to a slow stick. Hashing takes about a minute per pass. A cloud upload depends on your connection; at 10 Mbit/s upload it is roughly 50 minutes.

## Risks until this is done

- All 60 videos exist in one place, on one SSD, outside git.
- They can be rebuilt only by re-rendering, and their frame sequences are also outside git.
- A published copy on YouTube or Instagram is the platform's re-encode, not the original file.
