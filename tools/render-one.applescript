-- Renders one frame in the frontmost Capture One document.
-- Args: sourceName outStem styles("|"-separated style names) recipeName outDir
-- Clones the source image's first variant, resets it to defaults, applies the styles to its Background layer in order,
-- processes it with the recipe as <outDir>/<outStem>.jpg, and returns the clone's layers.
on run argv
	set {srcName, outStem, styleText, recipeName, outDir} to argv
	set styleNames to {}
	if styleText is not "" then
		set AppleScript's text item delimiters to "|"
		set styleNames to text items of styleText
		set AppleScript's text item delimiters to ""
	end if
	set outFolder to POSIX file outDir

	tell application "Capture One"
		set doc to current document
		set img to missing value
		repeat with i in (images of doc)
			if name of i starts with (srcName & ".") then set img to contents of i
		end repeat
		if img is missing value then error "No image named " & srcName & ".* in the current collection of " & (name of doc)

		set v to clone variant (first variant of img)
		-- start every render from Capture One's defaults: imported raws can carry older looks (XMP)
		reset adjustments v
		delete (every layer of v whose kind is not background)
		set bg to first layer of v whose kind is background
		repeat with s in styleNames
			apply style bg named (contents of s)
		end repeat

		tell recipe recipeName of doc
			set root folder location to outFolder
			set root folder type to custom location -- after the location, or C1 keeps "output location"
			set output sub folder to ""
			set output name format to outStem
			set existing files to overwrite
			set output format to JPEG
			set JPEG quality to 100
			set include GPS to false
		end tell
		set jid to process v recipe recipeName
		if jid starts with "ERROR" then error jid

		set report to ""
		repeat with L in (layers of v)
			set report to report & (name of L) & " @" & (opacity of L) & "%; "
		end repeat
		return report
	end tell
end run
