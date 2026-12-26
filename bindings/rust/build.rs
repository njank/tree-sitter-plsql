fn main() {
    let src_dir = std::path::Path::new("src");

    let mut config = cc::Build::new();
    config.std("c11").include(src_dir);

    #[cfg(target_env = "msvc")]
    config.flag("-utf-8");

    for file in ["parser.c", "scanner.c"] {
        let path = src_dir.join(file);
        println!("cargo:rerun-if-changed={}", path.display());
        config.file(path);
    }

    config.compile("tree-sitter-plsql");
}
