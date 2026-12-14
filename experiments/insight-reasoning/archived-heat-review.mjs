// Explicit same-assistant editorial review of the actual archived EPA text.
// This is a development reference, not independent factual approval.
export const archivedHeatReview=Object.freeze({
 source_revision:"64326b964b49a3106212d5be2353a7b6740a634e16cb7364d179de881ee332d1",
 review_method:"same_assistant_archive_recheck",
 selected:[
  {block_index:7,block_sha256:"b64e85bfbb00ee14d61f75b36ee403bb077319ea1b55ce3ac63be74199ca9b14",offset:0,length:253,candidate_id:"87979f5fe275eaaef1378f50b603b368ccbdab354fb922767d544380443092a7",statement:"EPA recommends considering vegetation, green or cool roofs and cool pavements in long-term urban heat planning.",reason:"The passage explicitly proposes these heat island reduction strategies for long-term planning; it does not quantify comparative effectiveness.",strength:"recommendation",scope:{population:"cities",setting:"urban heat adaptation planning",outcome:"lower urban temperatures",period:"long-term planning for future extreme heat events",condition:"incorporation of heat island reduction strategies"}},
  {block_index:22,block_sha256:"849716e70b2f611970ece2775739b09e3f8afa1d2c18e29d10cfcc9652c9e588",offset:0,length:101,candidate_id:null,statement:"EPA recommends providing community cooling centers, particularly in areas with low-income, older and young populations.",reason:"The list item in Responses to Heat Waves explicitly names cooling centers and priority population groups; it does not establish a measured health effect.",strength:"recommendation",scope:{population:"low-income, older and young populations",setting:"community response to heat waves",outcome:"provision of community cooling centers",period:"during heat waves",condition:"particular attention to areas with these populations"}}
 ],
 excluded:[
  {candidate_id:"62fa4e876f5dd70f2bfe70dcfe4329eddf19861ed2de432c2f1a4e4c9ea71835",reason:"General planning statement; not selected as a specific new recommendation."},
  {candidate_id:"a7e13fe283218cb0e63d1b4c8f5579e4b99d0c11f2ad567a148b5a8e2465a205",reason:"Infrastructure and energy resilience; relevant to a different follow-up."},
  {candidate_id:"79bb3cef222e4d67c9371ee8c9efdbdb813ba5420d2c5c1d7772be4e8a75aaf6",reason:"Introductory sentence, does not specify an intervention."},
  {candidate_id:"bbe0d8cf0ad3cc6f412327df4cec451a5932ced1327477bed791e68e17f3ea22",reason:"Sentence boundary split at U.S.; incomplete quotation."},
  {candidate_id:"80d6b07d0bd4008f6c00c2add78738e7be4a799ef0343f96e2b91783cdb1e425",reason:"Broad effectiveness language, no comparative outcome or estimate in excerpt."},
  {candidate_id:"d79dc5a99f228f566d60d502eb0ad7eeef4ccd882e7481aaf362b84f20577a03",reason:"Background exposure mechanism, not a new specific intervention."},
  {candidate_id:"6eea3a9129a9ed106c39962a23e4dc980a566830b64100f53dfec967bf45045c",reason:"Context-dependent reference to preceding measures; no measured group-specific effect."}
 ]
});
