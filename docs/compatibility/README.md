# Camera compatibility policy

No camera/firmware combination is supported by GR Studio merely because it appears in GRKit documentation. Each release must record:

- Camera model and variant
- Exact firmware version
- GRKit upstream runtime commit used
- GR Studio module/package versions
- Test date and test result (boot, menu, preview, capture, settings persistence, uninstall/recovery)
- Known limitations

Do not write a package to a camera unless its exact model and firmware pair is listed as tested. Keep firmware binaries out of this repository.
