Place the approved, unchanged PHP source files in this directory:

- handler.php
- handler_security.php
- updater.php

Run `npm run package:handlers` to generate `handlers/cloud-agent-handlers.zip`. The ZIP root will contain only the three PHP files. The script deliberately does not create a misleading archive if any source file is missing.
