# Changelog

## [0.8.0](https://github.com/jplanckeel/Tribbae/compare/v0.7.0...v0.8.0) (2026-12-20)


### Features

* **gifts:** let the list's tribe mark a gift it already has ([#176](https://github.com/jplanckeel/Tribbae/issues/176)) ([89616a8](https://github.com/jplanckeel/Tribbae/commit/89616a82fa6c73e19426ac5c003c8d15f1c51a2e))


### Bug Fixes

* **deps:** bump golang.org/x/net to v0.64.0 ([#189](https://github.com/jplanckeel/Tribbae/issues/189)) ([71ed4a0](https://github.com/jplanckeel/Tribbae/commit/71ed4a00fe7a7e21e076314c4b22e43e102c7f76))
* **frontend:** give small buttons a 44px touch area ([#194](https://github.com/jplanckeel/Tribbae/issues/194)) ([97b6254](https://github.com/jplanckeel/Tribbae/commit/97b6254b55181f9afaebce56c28dd0fe8879fcc0))
* **gifts:** reserve a gift without an account at once ([#175](https://github.com/jplanckeel/Tribbae/issues/175)) ([2ab7eae](https://github.com/jplanckeel/Tribbae/commit/2ab7eaeed005696cbbd2553f7ac310de9806f96e))
* **ui:** drop em dashes from visible copy ([#195](https://github.com/jplanckeel/Tribbae/issues/195)) ([80665a3](https://github.com/jplanckeel/Tribbae/commit/80665a3f79367e82b987c4f44cc8709e00c2e025))
* **ui:** make form controls and the dark button readable ([#188](https://github.com/jplanckeel/Tribbae/issues/188)) ([2b989a3](https://github.com/jplanckeel/Tribbae/commit/2b989a341966df2cfee3824b48ac795043d9851a))
* **ui:** make links and placeholders meet text contrast ([#191](https://github.com/jplanckeel/Tribbae/issues/191)) ([5a7b824](https://github.com/jplanckeel/Tribbae/commit/5a7b824dac5627fc8cd12ee9940246940f52d899))


### Performance Improvements

* **frontend:** animate progress bars and switches with transforms ([#193](https://github.com/jplanckeel/Tribbae/issues/193)) ([99ead8b](https://github.com/jplanckeel/Tribbae/commit/99ead8bb8197ca9ce2321d7f88cf545ad14cff50))


### Code Refactoring

* **ui:** name the fixed colors used across screens ([#192](https://github.com/jplanckeel/Tribbae/issues/192)) ([eed35b8](https://github.com/jplanckeel/Tribbae/commit/eed35b82a011a9b3e90b6f5b467a1cba41cbdf5c))


### Documentation

* add product and design context for ui work ([#187](https://github.com/jplanckeel/Tribbae/issues/187)) ([04d7876](https://github.com/jplanckeel/Tribbae/commit/04d78768f0d0ecfa0daeb59adc2e56c8280b5cd7))

## [0.7.0](https://github.com/jplanckeel/Tribbae/compare/v0.6.0...v0.7.0) (2026-11-30)


### Features

* add shared tag logic for the web and android clients ([#172](https://github.com/jplanckeel/Tribbae/issues/172)) ([66a6ddf](https://github.com/jplanckeel/Tribbae/commit/66a6ddf283f20c1339edaa24da23032294ed2bca))
* **android:** pick, filter and edit tags by category ([#174](https://github.com/jplanckeel/Tribbae/issues/174)) ([0f52d41](https://github.com/jplanckeel/Tribbae/commit/0f52d41edb585179c033edf7fa19feca59ee1b4d))
* **backend:** serve assetlinks.json so android opens tribbae.fr links ([#78](https://github.com/jplanckeel/Tribbae/issues/78)) ([2e83f4d](https://github.com/jplanckeel/Tribbae/commit/2e83f4daebda2d2e89339f947cdeac3ea664b57f))
* dictate several shopping items at once ([#163](https://github.com/jplanckeel/Tribbae/issues/163)) ([4387142](https://github.com/jplanckeel/Tribbae/commit/438714200be383380bcac701ce047b69dbe4a892))
* **frontend:** pick, filter and edit tags by category ([#173](https://github.com/jplanckeel/Tribbae/issues/173)) ([4debfa1](https://github.com/jplanckeel/Tribbae/commit/4debfa147f4b9566c950ff9f363b7d0e4e7decf2))
* merge the idee category into activite ([#167](https://github.com/jplanckeel/Tribbae/issues/167)) ([f04e7f4](https://github.com/jplanckeel/Tribbae/commit/f04e7f402d1b71b642eef8fb4d8be7c89b22bab1))
* **tags:** add tag lists by category for each tribe ([#171](https://github.com/jplanckeel/Tribbae/issues/171)) ([13ea885](https://github.com/jplanckeel/Tribbae/commit/13ea8852c2556850556c4f3f2e5db211f237baec))


### Dependencies

* Bump appfunctions from 1.0.0-rc01 to 1.0.0 ([#157](https://github.com/jplanckeel/Tribbae/issues/157)) ([0fc358b](https://github.com/jplanckeel/Tribbae/commit/0fc358b8373774a92f92d1b36d3283365bc51dfb))
* Bump go.mongodb.org/mongo-driver/v2 from 2.10.0 to 2.10.1 in /backend in the go-patch group across 1 directory ([#153](https://github.com/jplanckeel/Tribbae/issues/153)) ([aa09e9c](https://github.com/jplanckeel/Tribbae/commit/aa09e9cf2a79b80e39ad39e80758ce0f24697f31))
* Bump the actions-minor group across 1 directory with 2 updates ([#155](https://github.com/jplanckeel/Tribbae/issues/155)) ([744ec14](https://github.com/jplanckeel/Tribbae/commit/744ec144ddc3b375b98f49776666d4b22a9b46bb))
* Bump the go-minor group across 1 directory with 3 updates ([#154](https://github.com/jplanckeel/Tribbae/issues/154)) ([09a00a8](https://github.com/jplanckeel/Tribbae/commit/09a00a8694bcbdaa8ca65e31a36838d578ef4bd9))
* Bump the kotlin-patch group with 2 updates ([#170](https://github.com/jplanckeel/Tribbae/issues/170)) ([987eb6d](https://github.com/jplanckeel/Tribbae/commit/987eb6d87642e29df112c1d5e37fc64c4193a9a4))

## [0.6.0](https://github.com/jplanckeel/Tribbae/compare/v0.5.0...v0.6.0) (2026-11-26)


### Features

* add the shared shopping list logic to both clients ([#147](https://github.com/jplanckeel/Tribbae/issues/147)) ([b8002a9](https://github.com/jplanckeel/Tribbae/commit/b8002a99b8d60bb8104c85b671d2ea27f20dc017))
* **android:** share the shopping list with the tribe ([#149](https://github.com/jplanckeel/Tribbae/issues/149)) ([4af069e](https://github.com/jplanckeel/Tribbae/commit/4af069e541ac773ae6ea300e5043381a253f5e77))
* **frontend:** share the shopping list with the tribe ([#148](https://github.com/jplanckeel/Tribbae/issues/148)) ([9081e84](https://github.com/jplanckeel/Tribbae/commit/9081e843c56efc090c14efac6819b00690936e7d))
* **frontend:** show visitors the app on the home page ([#164](https://github.com/jplanckeel/Tribbae/issues/164)) ([781f7c5](https://github.com/jplanckeel/Tribbae/commit/781f7c5453b51b6923438ecf5b65bdceb1bc1556))
* **frontend:** show visitors what tribbae is on the home page ([#160](https://github.com/jplanckeel/Tribbae/issues/160)) ([d07c4a1](https://github.com/jplanckeel/Tribbae/commit/d07c4a160f2e8137b4b7c43e768fd3044d63da32))
* open an idea's image full screen ([#159](https://github.com/jplanckeel/Tribbae/issues/159)) ([9f97c6d](https://github.com/jplanckeel/Tribbae/commit/9f97c6dca7fb2bce619958faa6fa84b041be71e3))
* **seo:** add guides for family searches and content for ai assistants ([#162](https://github.com/jplanckeel/Tribbae/issues/162)) ([ab03a96](https://github.com/jplanckeel/Tribbae/commit/ab03a9699a97a800d54e145e1cd0e8949657cfe4))
* **seo:** get tribbae indexed and ranked on its name ([#161](https://github.com/jplanckeel/Tribbae/issues/161)) ([9654dfe](https://github.com/jplanckeel/Tribbae/commit/9654dfe95412660ade764533c088047095aef40f))
* swipe between the ideas of a folder ([#158](https://github.com/jplanckeel/Tribbae/issues/158)) ([22c212a](https://github.com/jplanckeel/Tribbae/commit/22c212a8da32e5169f0104baa97b3430da89288d))


### Bug Fixes

* **android:** keep the recipe picker sheet in place at the end of the list ([#151](https://github.com/jplanckeel/Tribbae/issues/151)) ([fa0a94d](https://github.com/jplanckeel/Tribbae/commit/fa0a94da81d9ef2e797314d3746f3ac54ca02357))
* **frontend:** keep the gift status of the list an idea was opened from ([#166](https://github.com/jplanckeel/Tribbae/issues/166)) ([d374b92](https://github.com/jplanckeel/Tribbae/commit/d374b921cb1d9b91f0dd067f6664759a3af6740b))
* **link:** keep a copy of instagram, facebook and tiktok images ([#152](https://github.com/jplanckeel/Tribbae/issues/152)) ([3df7f2a](https://github.com/jplanckeel/Tribbae/commit/3df7f2a270a7d2ac7d64c7ab705c0dcf216ecfe9))
* **link:** show a gift reservation only in its list ([#165](https://github.com/jplanckeel/Tribbae/issues/165)) ([5561fd9](https://github.com/jplanckeel/Tribbae/commit/5561fd90b7482ae4e87f7f79303c4fbb4a264e8d))


### Dependencies

* Bump gradle-wrapper from 9.9.0 to 9.9.1 in the kotlin-patch group ([#143](https://github.com/jplanckeel/Tribbae/issues/143)) ([1fbbe50](https://github.com/jplanckeel/Tribbae/commit/1fbbe5079ed3ce7db098042a5f8a68bf3e04f814))
* Bump org.jetbrains.kotlinx:kotlinx-serialization-json from 1.12.0 to 1.13.0 in the kotlin-minor group across 1 directory ([#144](https://github.com/jplanckeel/Tribbae/issues/144)) ([0701604](https://github.com/jplanckeel/Tribbae/commit/0701604512b6e47c74d3d95e937c0071f2136591))
* Bump the go-minor group across 1 directory with 3 updates ([#142](https://github.com/jplanckeel/Tribbae/issues/142)) ([d3f5b67](https://github.com/jplanckeel/Tribbae/commit/d3f5b673bb5882e0e6bb1e669efdb9501373fc90))
* Bump the kotlin-patch group with 4 updates ([#156](https://github.com/jplanckeel/Tribbae/issues/156)) ([bdedd46](https://github.com/jplanckeel/Tribbae/commit/bdedd4654bd5ab39d4d713a408d9ad0349d14103))

## [0.5.0](https://github.com/jplanckeel/Tribbae/compare/v0.4.0...v0.5.0) (2026-11-16)


### Features

* **backend:** share one shopping list per tribe ([#141](https://github.com/jplanckeel/Tribbae/issues/141)) ([6c437a3](https://github.com/jplanckeel/Tribbae/commit/6c437a3cacd38716abbd02756abbd6206a7caa08))


### Bug Fixes

* complete the legal notices and add an account deletion page ([#145](https://github.com/jplanckeel/Tribbae/issues/145)) ([ab37fb5](https://github.com/jplanckeel/Tribbae/commit/ab37fb5d981b7f72e3f5e086cb8261ca1dada02f))

## [0.4.0](https://github.com/jplanckeel/Tribbae/compare/v0.3.0...v0.4.0) (2026-11-13)


### ⚠ BREAKING CHANGES

* **android:** require android 8 ([#124](https://github.com/jplanckeel/Tribbae/issues/124))
* replace favorites with likes ([#102](https://github.com/jplanckeel/Tribbae/issues/102))

### Features

* add terms of use and a legal notice ([#120](https://github.com/jplanckeel/Tribbae/issues/120)) ([388bf5c](https://github.com/jplanckeel/Tribbae/commit/388bf5c6c5b947b4555d7951adf2e35dbb2171ae))
* **android:** offer a gift from a shared gift list link ([#132](https://github.com/jplanckeel/Tribbae/issues/132)) ([c5d355b](https://github.com/jplanckeel/Tribbae/commit/c5d355b4a3b0e1eb527a09d7a1d274e267601624))
* **android:** show failed actions in a toast ([#96](https://github.com/jplanckeel/Tribbae/issues/96)) ([c5cae48](https://github.com/jplanckeel/Tribbae/commit/c5cae4878744ee8324b5364540de1f85d534c022))
* ask for confirmation before publishing ([#94](https://github.com/jplanckeel/Tribbae/issues/94)) ([d022fd7](https://github.com/jplanckeel/Tribbae/commit/d022fd785712b19211d44486678da0da51fa92b4))
* **backend:** let people report and block, and admins act on reports ([#118](https://github.com/jplanckeel/Tribbae/issues/118)) ([8cb64ad](https://github.com/jplanckeel/Tribbae/commit/8cb64add1d362bcaeb823df535b2cc6d522ed9f8))
* find your own ideas from the explorer search ([#103](https://github.com/jplanckeel/Tribbae/issues/103)) ([e1188a0](https://github.com/jplanckeel/Tribbae/commit/e1188a0fe794ffdfb986322d9b7e6f3994e72abc))
* **folder:** reuse and revoke share links ([#95](https://github.com/jplanckeel/Tribbae/issues/95)) ([db10824](https://github.com/jplanckeel/Tribbae/commit/db1082414547733c1b7dda21824a82cad002c99b))
* group every setting on one screen ([#109](https://github.com/jplanckeel/Tribbae/issues/109)) ([d8c1dd4](https://github.com/jplanckeel/Tribbae/commit/d8c1dd4c66b3dc9ae3429821b613c73e974546ac))
* let relatives offer a gift from a shared gift list ([#130](https://github.com/jplanckeel/Tribbae/issues/130)) ([31e711b](https://github.com/jplanckeel/Tribbae/commit/31e711b33e3c3d758ef2d216e640836a6292cabf))
* mark an idea as done and keep a memory ([#131](https://github.com/jplanckeel/Tribbae/issues/131)) ([a828b53](https://github.com/jplanckeel/Tribbae/commit/a828b534724b9a7023c3231b5939a1d323c4761e))
* open an idea's address in google maps ([#107](https://github.com/jplanckeel/Tribbae/issues/107)) ([1e80b0d](https://github.com/jplanckeel/Tribbae/commit/1e80b0d14b4abd3976cb04042955e41fde1f4ee0))
* replace favorites with likes ([#102](https://github.com/jplanckeel/Tribbae/issues/102)) ([61f8386](https://github.com/jplanckeel/Tribbae/commit/61f83866fee291d81370efe3c773709eeb280d06))
* report content and block accounts from the apps ([#119](https://github.com/jplanckeel/Tribbae/issues/119)) ([3cde673](https://github.com/jplanckeel/Tribbae/commit/3cde67315f6bd378983b861d3505197eff8f7df9))
* show who can see ideas and folders ([#92](https://github.com/jplanckeel/Tribbae/issues/92)) ([748b6be](https://github.com/jplanckeel/Tribbae/commit/748b6bea4fa3d607af3347f99699c589bb620b5b))


### Bug Fixes

* **android:** apply repeated searches and hide folder filters in explore ([#89](https://github.com/jplanckeel/Tribbae/issues/89)) ([734b5e5](https://github.com/jplanckeel/Tribbae/commit/734b5e55a11da62fb96f0184eaeab47b0a8c94fa))
* **android:** clear the day-after question once answered ([#136](https://github.com/jplanckeel/Tribbae/issues/136)) ([e26039f](https://github.com/jplanckeel/Tribbae/commit/e26039f2c03e9a06c2d5541a6c502e67b62253d1))
* **android:** keep the whole draft when opening more details ([#88](https://github.com/jplanckeel/Tribbae/issues/88)) ([bcaae5e](https://github.com/jplanckeel/Tribbae/commit/bcaae5e4144364f90901cefeec44fc113a4527e0))
* **android:** make the sign-in dialogs readable in dark mode ([#86](https://github.com/jplanckeel/Tribbae/issues/86)) ([813b483](https://github.com/jplanckeel/Tribbae/commit/813b4830cc488fe7163abdce0696a97e248df510))
* **android:** open tribe ideas the same way from home and explore ([#90](https://github.com/jplanckeel/Tribbae/issues/90)) ([c099172](https://github.com/jplanckeel/Tribbae/commit/c0991725d9ae575cf185088a97582f256aa73de7))
* **android:** send signed-out likes to the sign-in screen ([#91](https://github.com/jplanckeel/Tribbae/issues/91)) ([1698222](https://github.com/jplanckeel/Tribbae/commit/16982228bcb44d5680ae61f55254e90cc066332a))
* **android:** show shared folders read-only to viewers ([#138](https://github.com/jplanckeel/Tribbae/issues/138)) ([c20cb56](https://github.com/jplanckeel/Tribbae/commit/c20cb56af207d01ed7f0c75ee59f466863e0c06d))
* **android:** show the site faq instead of a stale copy ([#116](https://github.com/jplanckeel/Tribbae/issues/116)) ([7e2ac48](https://github.com/jplanckeel/Tribbae/commit/7e2ac48a8177b7377b951d23421f6e4fbdd1c58d))
* **android:** stop logging passwords, tokens and server replies ([#125](https://github.com/jplanckeel/Tribbae/issues/125)) ([7a5747b](https://github.com/jplanckeel/Tribbae/commit/7a5747b87d09404cd6ce157889d6557151ebd8dd))
* **android:** use the tribbae icon in reminder notifications ([#100](https://github.com/jplanckeel/Tribbae/issues/100)) ([fbecfab](https://github.com/jplanckeel/Tribbae/commit/fbecfabeac508d95865a5647846f777a4a0da630))
* **android:** warn before sign-out erases unsent changes ([#87](https://github.com/jplanckeel/Tribbae/issues/87)) ([13b9cd3](https://github.com/jplanckeel/Tribbae/commit/13b9cd3864063db545b1bd5ce95ad1a5fa20f500))
* **comment:** one deletion rule everywhere and no orphan comments ([#121](https://github.com/jplanckeel/Tribbae/issues/121)) ([2418b7f](https://github.com/jplanckeel/Tribbae/commit/2418b7f69f9081a18ac7e868847308f9067dbe63))
* **deps:** bump brotli and compress to fix govulncheck ([#97](https://github.com/jplanckeel/Tribbae/issues/97)) ([58fcfaf](https://github.com/jplanckeel/Tribbae/commit/58fcfaf898892fcd191d94f632a3068b583982cc))
* finish the moderation follow-ups found in qa ([#128](https://github.com/jplanckeel/Tribbae/issues/128)) ([44787b6](https://github.com/jplanckeel/Tribbae/commit/44787b668e4cad3b84ba627bea2ac3a14091ee1b))
* **folder:** save the gift list setting ([#133](https://github.com/jplanckeel/Tribbae/issues/133)) ([767e311](https://github.com/jplanckeel/Tribbae/commit/767e3119d9dea51cba8e6fb29ace3ae461ce35a9))
* **folder:** show gifts the tribe already bought as offered ([#140](https://github.com/jplanckeel/Tribbae/issues/140)) ([f448022](https://github.com/jplanckeel/Tribbae/commit/f4480226430b5b7d926c77c338b0d44d6222ceee))
* **frontend:** keep the gift sheet open after reserving ([#134](https://github.com/jplanckeel/Tribbae/issues/134)) ([b90c1c5](https://github.com/jplanckeel/Tribbae/commit/b90c1c5c0296010c172c2723c2ab14a0ca1fe5cc))
* **frontend:** say where the eve reminder is delivered ([#123](https://github.com/jplanckeel/Tribbae/issues/123)) ([ed94b13](https://github.com/jplanckeel/Tribbae/commit/ed94b13055c61c787a8bb61309ef2480aa3eb226))
* keep the chosen day when quickly marking an idea done ([#135](https://github.com/jplanckeel/Tribbae/issues/135)) ([eb9de8a](https://github.com/jplanckeel/Tribbae/commit/eb9de8a57b5076735493f8e1e5f4b3b23adcf882))
* keep the date when saving a community idea ([#85](https://github.com/jplanckeel/Tribbae/issues/85)) ([d8fe20f](https://github.com/jplanckeel/Tribbae/commit/d8fe20fd1eb536821f7e39397fab0a7d5081027f))
* make publishing through a public folder consistent ([#99](https://github.com/jplanckeel/Tribbae/issues/99)) ([af81132](https://github.com/jplanckeel/Tribbae/commit/af81132e9933e8e1a9da928f80d2ed55dbde1e1f))
* never publish an idea through a preselected folder ([#93](https://github.com/jplanckeel/Tribbae/issues/93)) ([266d875](https://github.com/jplanckeel/Tribbae/commit/266d8751db38e9e29941cdb8b7d37f1e9b3a638c))
* only ask « c'était bien ? » to people who can answer ([#137](https://github.com/jplanckeel/Tribbae/issues/137)) ([f28f2bc](https://github.com/jplanckeel/Tribbae/commit/f28f2bc41a0b4210d9530a80582a490f740a8d90))
* put saving first on other people's ideas ([#106](https://github.com/jplanckeel/Tribbae/issues/106)) ([404ef61](https://github.com/jplanckeel/Tribbae/commit/404ef6118b766faee6b6e1182ad3247fac0a3e87))
* say where each home section comes from ([#105](https://github.com/jplanckeel/Tribbae/issues/105)) ([27d6c70](https://github.com/jplanckeel/Tribbae/commit/27d6c70e20f712dce149c1431147115d21ec0c50))
* show every recipe in the shopping list ([#108](https://github.com/jplanckeel/Tribbae/issues/108)) ([e4050db](https://github.com/jplanckeel/Tribbae/commit/e4050dbfd8b57aa30ee932048abec3f45460d4d4))
* tell public folders and tribe pages apart ([#104](https://github.com/jplanckeel/Tribbae/issues/104)) ([61a0ca5](https://github.com/jplanckeel/Tribbae/commit/61a0ca58d5a94d7fe31d7b03ee776b33e381f97f))
* use one word for each sharing action ([#101](https://github.com/jplanckeel/Tribbae/issues/101)) ([eee17b9](https://github.com/jplanckeel/Tribbae/commit/eee17b9e5ec4a968848682b54c44b6e3d18fd277))


### Documentation

* split claude.md into per-area reference docs ([#139](https://github.com/jplanckeel/Tribbae/issues/139)) ([08385b3](https://github.com/jplanckeel/Tribbae/commit/08385b32edb03fd9e5bedd93b9c8015d32eeb648))


### Dependencies

* bump appfunctions from 1.0.0-alpha13 to 1.0.0-beta01 ([#84](https://github.com/jplanckeel/Tribbae/issues/84)) ([835b557](https://github.com/jplanckeel/Tribbae/commit/835b55778e3fcb20aa32f789a783372cf40758bc))
* bump appfunctions from 1.0.0-beta01 to 1.0.0-rc01 ([#115](https://github.com/jplanckeel/Tribbae/issues/115)) ([76cacd2](https://github.com/jplanckeel/Tribbae/commit/76cacd2e1f238ee76dcdf60056e8b66cb2f5cf4e))
* bump softprops/action-gh-release from 3.0.3 to 3.0.4 in the actions-patch group across 1 directory ([#112](https://github.com/jplanckeel/Tribbae/issues/112)) ([c699813](https://github.com/jplanckeel/Tribbae/commit/c69981316955170d56c22b253fb9cd84691c8cb4))
* bump the actions-minor group across 1 directory with 2 updates ([#114](https://github.com/jplanckeel/Tribbae/issues/114)) ([a8aa899](https://github.com/jplanckeel/Tribbae/commit/a8aa899365fa79041caf92cdb2b473a0cf4bf907))
* bump the go-minor group in /backend with 3 updates ([#82](https://github.com/jplanckeel/Tribbae/issues/82)) ([56c2b9e](https://github.com/jplanckeel/Tribbae/commit/56c2b9ee5047d41fe6cd3ec3ae92eee2a1ffe0ca))
* bump the kotlin-minor group across 1 directory with 2 updates ([#127](https://github.com/jplanckeel/Tribbae/issues/127)) ([68a785e](https://github.com/jplanckeel/Tribbae/commit/68a785e907613d59186bd7fc5dcedca6b8d2a0fe))
* bump the kotlin-minor group with 2 updates ([#83](https://github.com/jplanckeel/Tribbae/issues/83)) ([54a43cd](https://github.com/jplanckeel/Tribbae/commit/54a43cd848c568f247d8b7669789c7fd8dddda3c))
* bump the kotlin-patch group across 1 directory with 3 updates ([#110](https://github.com/jplanckeel/Tribbae/issues/110)) ([e65b2ec](https://github.com/jplanckeel/Tribbae/commit/e65b2ec4159b34c0ac2c8621529a1b48e8c1caf2))


### Build System

* **android:** enable unit tests on release for compose preview ([#129](https://github.com/jplanckeel/Tribbae/issues/129)) ([cd7fd3a](https://github.com/jplanckeel/Tribbae/commit/cd7fd3aaf1d13b5384abc54a8f4399f272a90932))
* **android:** include android resources in unit tests for compose preview ([#126](https://github.com/jplanckeel/Tribbae/issues/126)) ([111c0ec](https://github.com/jplanckeel/Tribbae/commit/111c0ecdfe5e18d31cd593ce1448e022f8b5bd1f))
* **android:** require android 8 ([#124](https://github.com/jplanckeel/Tribbae/issues/124)) ([4cfa2be](https://github.com/jplanckeel/Tribbae/commit/4cfa2bed907819122d5577f3b09f13ff016ab6cc))

## [0.3.0](https://github.com/jplanckeel/Tribbae/compare/v0.2.0...v0.3.0) (2026-10-31)


### Features

* **android:** let gemini create ideas and folders through app functions ([#74](https://github.com/jplanckeel/Tribbae/issues/74)) ([b34b4f1](https://github.com/jplanckeel/Tribbae/commit/b34b4f1e4319f3f245d6406223d39928f150bae8))
* group shopping list quantities and bring every recipe into it ([#80](https://github.com/jplanckeel/Tribbae/issues/80)) ([7bb871f](https://github.com/jplanckeel/Tribbae/commit/7bb871fa061e4fb209910f4b6243a1a6b87f7754))
* pick dates with a wheel picker on web and android ([#81](https://github.com/jplanckeel/Tribbae/issues/81)) ([2beff6c](https://github.com/jplanckeel/Tribbae/commit/2beff6ced8159cd8e01475c771170c9ba24facd6))


### Bug Fixes

* show the current tipi logo on the welcome screen ([#75](https://github.com/jplanckeel/Tribbae/issues/75)) ([c00d448](https://github.com/jplanckeel/Tribbae/commit/c00d448235525eab35a9a7662bff32ad571e4b8d))


### Documentation

* update the readme to the current state of the project ([#77](https://github.com/jplanckeel/Tribbae/issues/77)) ([4c3478e](https://github.com/jplanckeel/Tribbae/commit/4c3478e30360776b43b4c7de8de67e8e771e4da8))

## [0.2.0](https://github.com/jplanckeel/Tribbae/compare/v0.1.0...v0.2.0) (2026-10-28)


### Features

* **folder:** email accounts added as collaborators of a folder ([#64](https://github.com/jplanckeel/Tribbae/issues/64)) ([4c471ce](https://github.com/jplanckeel/Tribbae/commit/4c471cecc31842581c43feb89054f7e17d1758a4))
* **frontend:** open the account settings from the desktop header ([#72](https://github.com/jplanckeel/Tribbae/issues/72)) ([999f257](https://github.com/jplanckeel/Tribbae/commit/999f2573b3f3924f943176878bcb5d403e9af8d9))
* **mcp:** expose list_folders, list_links and create_link over streamable http ([#68](https://github.com/jplanckeel/Tribbae/issues/68)) ([02882a1](https://github.com/jplanckeel/Tribbae/commit/02882a19ac1ac9db506fc3f21fc599ffe2274ef2))
* **oauth:** add an oauth 2.1 authorization server for remote mcp clients ([#67](https://github.com/jplanckeel/Tribbae/issues/67)) ([b95c545](https://github.com/jplanckeel/Tribbae/commit/b95c5455d6bf70ffe565936bece734bf584b20d8))
* **oauth:** show and revoke connected apps on web and android ([#69](https://github.com/jplanckeel/Tribbae/issues/69)) ([877c425](https://github.com/jplanckeel/Tribbae/commit/877c425072f4cabc7fac488fed7b52e7a6ea1901))
* **tribe:** email the removed member and the new owner ([#63](https://github.com/jplanckeel/Tribbae/issues/63)) ([ed6da51](https://github.com/jplanckeel/Tribbae/commit/ed6da512814515dedf484bc1551837d51a5dd05d))


### Bug Fixes

* **android:** sign the release apk so it can be installed ([#73](https://github.com/jplanckeel/Tribbae/issues/73)) ([3ead509](https://github.com/jplanckeel/Tribbae/commit/3ead5092649d18ddc93507f48b0caf94ee0be77a))
* **deps:** bump golang.org/x/net to v0.62.0 ([#70](https://github.com/jplanckeel/Tribbae/issues/70)) ([95648be](https://github.com/jplanckeel/Tribbae/commit/95648be63f5b88bcbf754b9a5a4a9a032a11af16))
* **frontend:** make the upcoming panel readable in dark mode ([#71](https://github.com/jplanckeel/Tribbae/issues/71)) ([cad350e](https://github.com/jplanckeel/Tribbae/commit/cad350e81f489661b3dcd69e08a092591d052f86))

## [0.1.0](https://github.com/jplanckeel/Tribbae/compare/v0.0.2...v0.1.0) (2026-10-27)


### ⚠ BREAKING CHANGES

* **android:** prepare the app for the play store ([#42](https://github.com/jplanckeel/Tribbae/issues/42))
* **tribe:** join a tribe by accepting an email invitation ([#28](https://github.com/jplanckeel/Tribbae/issues/28))

### Features

* add a dark theme following the « veillée » palette ([#40](https://github.com/jplanckeel/Tribbae/issues/40)) ([1435b8e](https://github.com/jplanckeel/Tribbae/commit/1435b8e5e6b850b3dc413da36cef523466cd3aea))
* add an about page ([#33](https://github.com/jplanckeel/Tribbae/issues/33)) ([d7b7ff9](https://github.com/jplanckeel/Tribbae/commit/d7b7ff93b3561d7ce1f3518c71eb2475423c97d3))
* **admin:** show new ideas, new and active accounts per week or month ([#60](https://github.com/jplanckeel/Tribbae/issues/60)) ([0ee8134](https://github.com/jplanckeel/Tribbae/commit/0ee81341853c136c4258f0f3a8d8477508244a5c))
* **auth:** explain publishing limits before saving on both clients ([b378eb4](https://github.com/jplanckeel/Tribbae/commit/b378eb41e64a1ce7d5a6d85d5793c913fd2f6f85))
* **auth:** verify the email address before publishing or inviting ([#53](https://github.com/jplanckeel/Tribbae/issues/53)) ([8e402b1](https://github.com/jplanckeel/Tribbae/commit/8e402b1548c8b3b826648f8b0ab8d78374977cd6))
* **backend:** send transactional emails through brevo ([#26](https://github.com/jplanckeel/Tribbae/issues/26)) ([98cc477](https://github.com/jplanckeel/Tribbae/commit/98cc4770bd4b0f94f168ea3a6af121011d33ea7e))
* compose ai requests as a sentence and keep or drop ideas ([#39](https://github.com/jplanckeel/Tribbae/issues/39)) ([0a56b19](https://github.com/jplanckeel/Tribbae/commit/0a56b19c423d3d70b560f49ef0543c60f54539a6))
* **folder:** invite people to the circle by email and cancel pending invitations ([#59](https://github.com/jplanckeel/Tribbae/issues/59)) ([fb096b2](https://github.com/jplanckeel/Tribbae/commit/fb096b2e5968044e339765f20fecd1f6f75930a9))
* implement plusDe function for proper elision in titles and add … ([#31](https://github.com/jplanckeel/Tribbae/issues/31)) ([7a583d1](https://github.com/jplanckeel/Tribbae/commit/7a583d12f1d253c6b28b88836b63d6de224ce231))
* move the site to tribbae.fr ([#29](https://github.com/jplanckeel/Tribbae/issues/29)) ([79524d7](https://github.com/jplanckeel/Tribbae/commit/79524d71121c33f15a614be0ea4cc7653bde91dc))
* redesign the tribe page around the campfire ([#38](https://github.com/jplanckeel/Tribbae/issues/38)) ([238cc4b](https://github.com/jplanckeel/Tribbae/commit/238cc4b191672db6456f463a0abcc3bb1275d462))
* renew the session token while the app is used ([#51](https://github.com/jplanckeel/Tribbae/issues/51)) ([e4d4d12](https://github.com/jplanckeel/Tribbae/commit/e4d4d12b0979570173165bf8e4bcb13d34a566d6))
* reset a forgotten password by email ([#27](https://github.com/jplanckeel/Tribbae/issues/27)) ([170d899](https://github.com/jplanckeel/Tribbae/commit/170d89974783f3780aa4dd1838780497edd1b4bd))
* resync an idea's details from its link ([#34](https://github.com/jplanckeel/Tribbae/issues/34)) ([1c53f95](https://github.com/jplanckeel/Tribbae/commit/1c53f9533b457a6bae14ebd546af0077762b36ca))
* **seo:** clean idea titles and write tribbae-first descriptions ([#32](https://github.com/jplanckeel/Tribbae/issues/32)) ([913dc38](https://github.com/jplanckeel/Tribbae/commit/913dc3832d7e8471d8c2312c89f04d7492f87719))
* share one page header across explorer, my ideas and tribe ([#37](https://github.com/jplanckeel/Tribbae/issues/37)) ([064a130](https://github.com/jplanckeel/Tribbae/commit/064a130e2cf82c0a08925d8cac0d6cf51a4cc405))
* **tribe:** join a tribe by accepting an email invitation ([#28](https://github.com/jplanckeel/Tribbae/issues/28)) ([8acc386](https://github.com/jplanckeel/Tribbae/commit/8acc386ecb56d58cbaafa4c06cf0f6e831c11ff7))
* upload idea photos to the server ([#41](https://github.com/jplanckeel/Tribbae/issues/41)) ([b0c5887](https://github.com/jplanckeel/Tribbae/commit/b0c5887776afbe1f353f713e419c08d39fffa3f6))


### Bug Fixes

* **android:** ask for the notification permission when a reminder is set ([#44](https://github.com/jplanckeel/Tribbae/issues/44)) ([e6071a3](https://github.com/jplanckeel/Tribbae/commit/e6071a3d893526eef321162c6a25459d6b4e4510))
* **android:** keep changes made offline until the server has them ([#49](https://github.com/jplanckeel/Tribbae/issues/49)) ([2bd2b55](https://github.com/jplanckeel/Tribbae/commit/2bd2b553286299290a06eb6148a2d8702a757976))
* **android:** make eve reminders reliable and open the camera again ([#50](https://github.com/jplanckeel/Tribbae/issues/50)) ([5278262](https://github.com/jplanckeel/Tribbae/commit/527826214231b662945dc999a5f5a2b024f57146))
* **android:** prepare the app for the play store ([#42](https://github.com/jplanckeel/Tribbae/issues/42)) ([75503ba](https://github.com/jplanckeel/Tribbae/commit/75503ba39b55a28bea00ed43dc7ffe82719bf451))
* cut link preview texts to the field limits ([#36](https://github.com/jplanckeel/Tribbae/issues/36)) ([c6ba488](https://github.com/jplanckeel/Tribbae/commit/c6ba48863c3c71072098240691dbfa1dc197ebbf))
* **seo:** validate ids read from the address before rendering ([#35](https://github.com/jplanckeel/Tribbae/issues/35)) ([63bfefb](https://github.com/jplanckeel/Tribbae/commit/63bfefb4aa533936cbf2f0fed4bd5309c8bd5151))
* use the tribbae.fr contact address instead of support@tribbae.com ([#30](https://github.com/jplanckeel/Tribbae/issues/30)) ([17d4fc5](https://github.com/jplanckeel/Tribbae/commit/17d4fc50b81f92f5bc360b0082acaf512fb2b0a2))


### Performance Improvements

* **backend:** serve every list query from a matching index ([#45](https://github.com/jplanckeel/Tribbae/issues/45)) ([283d0b3](https://github.com/jplanckeel/Tribbae/commit/283d0b3c504b0d9004d707540158d2698f33079a))


### Code Refactoring

* refont design with camp fire style ([#3](https://github.com/jplanckeel/Tribbae/issues/3)) ([07a1447](https://github.com/jplanckeel/Tribbae/commit/07a14472057f991e4cd181bdc895a0157c63fb4a))
* remove dead code ([#52](https://github.com/jplanckeel/Tribbae/issues/52)) ([9c548a3](https://github.com/jplanckeel/Tribbae/commit/9c548a3429d481c47d3a9d6d3fcd4cb1bb907c87))
* remove outdated documentation files for backend API, code quality, frontend web, mobile development, and project overview ([f809037](https://github.com/jplanckeel/Tribbae/commit/f809037ac495b4a2f59970f2a132012401c77f8c))


### Documentation

* require dco sign-off on every commit ([#11](https://github.com/jplanckeel/Tribbae/issues/11)) ([3131050](https://github.com/jplanckeel/Tribbae/commit/3131050c8e5bc919fdb298b7c74933f15fca016a))


### Dependencies

* bump docker/login-action from 4.6.0 to 4.7.0 in the actions-minor group ([#58](https://github.com/jplanckeel/Tribbae/issues/58)) ([a19fcf2](https://github.com/jplanckeel/Tribbae/commit/a19fcf2fd06c196be2d11ddcd90f69f4414a20f0))
* bump gradle-wrapper from 9.8.1 to 9.8.2 in the kotlin-patch group ([#54](https://github.com/jplanckeel/Tribbae/issues/54)) ([eec674d](https://github.com/jplanckeel/Tribbae/commit/eec674d47a0065d54a991680857fb26b55a97697))
* bump node from 25-alpine to 26-alpine in the docker-major group ([#55](https://github.com/jplanckeel/Tribbae/issues/55)) ([fb8d29a](https://github.com/jplanckeel/Tribbae/commit/fb8d29aa9dfb1d35da296cfa7debb71eed101f69))
* bump org.jetbrains.kotlinx:kotlinx-serialization-json from 1.11.0 to 1.12.0 in the kotlin-minor group ([#56](https://github.com/jplanckeel/Tribbae/issues/56)) ([fb5a04a](https://github.com/jplanckeel/Tribbae/commit/fb5a04a46a88285ee695e9f22fcda4d170071ce9))
* bump the docker-minor group with 2 updates ([#57](https://github.com/jplanckeel/Tribbae/issues/57)) ([ac77eca](https://github.com/jplanckeel/Tribbae/commit/ac77eca2c5bfb1dce69e209b50ac92fd82c7e08b))
* bump the npm-minor group across 1 directory with 2 updates ([#12](https://github.com/jplanckeel/Tribbae/issues/12)) ([7823df4](https://github.com/jplanckeel/Tribbae/commit/7823df498e807ec5300b86aa17dc2f09e318337a))


### Build System

* **android:** shrink release builds with r8 ([#48](https://github.com/jplanckeel/Tribbae/issues/48)) ([aa22391](https://github.com/jplanckeel/Tribbae/commit/aa22391e6a57a8066a049c62463ac11620fa7f63))
* **deps-dev:** bump eslint from 10.12.0 to 10.13.0 in /frontend in the npm-minor group ([#8](https://github.com/jplanckeel/Tribbae/issues/8)) ([7508f5e](https://github.com/jplanckeel/Tribbae/commit/7508f5e74dca2f27125a375279bcb9ebd1f74272))
* **deps:** bump node from 24-alpine to 25-alpine in the docker-major group ([#7](https://github.com/jplanckeel/Tribbae/issues/7)) ([6341b82](https://github.com/jplanckeel/Tribbae/commit/6341b82e35919a79f85982901ba33409a1cc4c55))
* **deps:** bump the kotlin-minor group with 8 updates ([#13](https://github.com/jplanckeel/Tribbae/issues/13)) ([6da744a](https://github.com/jplanckeel/Tribbae/commit/6da744a0049f84a5a875b842d3c61d9c0065ccf3))
