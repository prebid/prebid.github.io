# Extract the Prebid.js integration examples that pages read from site.data.prebidjs_examples
# into _data/prebidjs_examples.json before Jekyll reads _data. Runs in every build (GitHub
# Actions, Netlify and local), so a missing example or docs marker fails the build.
Jekyll::Hooks.register :site, :after_init do |site|
  system('node', File.join(site.source, '.github/scripts/fetch-prebidjs-examples.js'), exception: true)
end
