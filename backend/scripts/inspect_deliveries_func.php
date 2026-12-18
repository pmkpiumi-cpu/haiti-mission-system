<?php
$content = file_get_contents('c:/Users/msi/Desktop/Haiti Syston/backend/app/Http/Controllers/UnRationController.php');
$start = strpos($content, 'function deliveries');
echo substr($content, $start, 500);
