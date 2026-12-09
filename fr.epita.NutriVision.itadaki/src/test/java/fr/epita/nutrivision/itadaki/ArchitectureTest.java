package fr.epita.nutrivision.itadaki;

import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

/**
 * Verrouille la Clean Architecture 4 couches (domain / application / adapters / infra) :
 * le domaine reste 100 % pur Java, sans aucune dependance framework.
 */
class ArchitectureTest {

    private static final String BASE_PACKAGE = "fr.epita.nutrivision.itadaki";
    private static JavaClasses classes;

    @BeforeAll
    static void importClasses() {
        classes = new ClassFileImporter()
                .withImportOption(ImportOption.Predefined.DO_NOT_INCLUDE_TESTS)
                .importPackages(BASE_PACKAGE);
    }

    @Test
    void domainShouldHaveNoFrameworkDependencies() {
        noClasses()
                .that().resideInAPackage("..domain..")
                .should().dependOnClassesThat().resideInAnyPackage(
                        "org.springframework..",
                        "jakarta.persistence..",
                        "jakarta.validation..",
                        "com.fasterxml..",
                        "io.swagger..",
                        "..application..",
                        "..adapters..",
                        "..infra.."
                )
                .allowEmptyShould(true)
                .check(classes);
    }

    @Test
    void applicationShouldNotDependOnAdaptersOrInfra() {
        noClasses()
                .that().resideInAPackage("..application..")
                .should().dependOnClassesThat().resideInAnyPackage(
                        "..adapters..",
                        "..infra.."
                )
                .allowEmptyShould(true)
                .check(classes);
    }

    @Test
    void adaptersShouldNotDependOnApplication() {
        noClasses()
                .that().resideInAPackage("..adapters..")
                .should().dependOnClassesThat().resideInAPackage("..application..")
                .allowEmptyShould(true)
                .check(classes);
    }
}
