# Netlify deploy previews and branch sites build with a command configured in Netlify,
# not in this repository, so generate the Sales Agent guides (_data/salesagent_docs.yml)
# here when building there. GitHub Actions runs the script as its own step, and local
# builds run it by hand (see README.md). A failed refresh fails the Netlify build.
if ENV['NETLIFY'] == 'true'
  Jekyll::Hooks.register :site, :after_init do |site|
    system('node', File.join(site.source, '.github/scripts/refresh-salesagent-docs.js'), exception: true)
  end
end
