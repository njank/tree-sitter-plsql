; CREATE FUNCTION ... AS MLE LANGUAGE JAVASCRIPT {{ ... }}
((mle_source) @injection.content
  (#set! injection.language "javascript"))
