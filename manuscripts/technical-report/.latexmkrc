# BibTeX runs in the output directory; give it this folder as an include directory for the bibliography file.
use Cwd;
$bibtex = 'bibtex --include-directory="' . getcwd() . '" %O %B';
