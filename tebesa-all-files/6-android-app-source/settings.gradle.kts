pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        // Offline copy of large artifacts that failed to download over a flaky connection.
        maven { url = uri("local-maven") }
        google()
        mavenCentral()
        maven { url = uri("https://maven-central.storage-download.googleapis.com/maven2") }
    }
}
rootProject.name = "Sway"
include(":app")
