<?php

namespace App\Http\Controllers;

use App\Models\Officer;
use App\Models\Document;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class OfficerDocumentController extends Controller
{
    public function index($officerId)
    {
        $officer = Officer::findOrFail($officerId);
        return response()->json($officer->documents);
    }

    public function store(Request $request, $officerId)
    {
        $request->validate([
            'document_type' => 'required|string',
            'file' => 'required|file|max:10240', // 10MB max
        ]);

        $officer = Officer::findOrFail($officerId);

        if ($request->hasFile('file')) {
            $file = $request->file('file');
            $fileName = $file->getClientOriginalName();
            
            // Store file in storage/app/public/documents/{officer_id}
            $path = $file->store("documents/{$officerId}", 'public');

            $document = $officer->documents()->create([
                'document_type' => $request->document_type,
                'file_name' => $fileName,
                'file_path' => $path,
            ]);

            return response()->json($document, 201);
        }

        return response()->json(['message' => 'No file uploaded'], 400);
    }

    public function destroy($officerId, $id)
    {
        $document = Document::where('officer_id', $officerId)->findOrFail($id);
        
        // Delete from storage
        if (Storage::disk('public')->exists($document->file_path)) {
            Storage::disk('public')->delete($document->file_path);
        }

        $document->delete();

        return response()->json(['message' => 'Document deleted']);
    }
}
