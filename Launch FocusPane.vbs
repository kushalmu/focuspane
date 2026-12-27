Set WshShell = CreateObject("WScript.Shell")
Set FSO = CreateObject("Scripting.FileSystemObject")
Dir = FSO.GetParentFolderName(WScript.ScriptFullName)
WshShell.CurrentDirectory = Dir
PyW = Dir & "\.venv\Scripts\pythonw.exe"
If Not FSO.FileExists(PyW) Then
    MsgBox "FocusPane is not set up yet. Please run 'Setup FocusPane.bat' once first.", 64, "FocusPane"
    WScript.Quit 1
End If
WshShell.Run """" & PyW & """ """ & Dir & "\FocusPane.pyw""", 0, False
