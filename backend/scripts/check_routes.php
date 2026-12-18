<?php
$content = file_get_contents('c:/Users/msi/Desktop/Haiti Syston/backend/routes/api.php');
$lines = explode("\n", $content);
foreach ($lines as $i => $l) {
    if (strpos($l, 'un-rations') !== false || strpos($l, 'UnRation') !== false) {
        echo ($i + 1) . ": $l\n";
    }
}
