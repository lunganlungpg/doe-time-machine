# The numbers of the JavaScript package against base R.
here <- if (dir.exists("r")) "r" else "."
w <- read.csv(file.path(here, "expected.csv")); w <- setNames(w$value, w$name)
b <- read.csv(file.path(here, "barley.csv"))
tt <- t.test(b$archer, b$goldthorpe, paired = TRUE)
peas <- cbind(c(5474, 6022, 705, 882, 428, 651, 787), c(1850, 2001, 224, 299, 152, 207, 277))
chi <- sum(apply(peas, 1, function(x) chisq.test(x, p = c(3, 1) / 4)$statistic))
q <- (1 + 2 * 0.75^10) / 3
m <- chisq.test(c(201, 399), p = c(q, 1 - q))
Y <- as.matrix(read.csv(file.path(here, "wheat.csv"), header = FALSE))
P <- sapply(1:5, function(j) sapply(1:5, function(i) mean(Y[(4 * i - 3):(4 * i), (5 * j - 4):(5 * j)])))
d <- data.frame(y = as.vector(P), row = gl(5, 1, 25), col = gl(5, 5))
ms <- function(f) { a <- anova(lm(f, d)); tail(a[["Mean Sq"]], 1) }
got <- c(tea = fisher.test(diag(4, 2), alternative = "greater")$p.value, barley_t = unname(tt$statistic),
         barley_p = tt$p.value, peas_chi = chi, peas_closer = pchisq(chi, 7),
         tested_chi = unname(m$statistic), tested_p = m$p.value,
         random = sqrt(2 * var(d$y) / 5), blocks = sqrt(2 * ms(y ~ row) / 5), latin = sqrt(2 * ms(y ~ row + col) / 5))
stopifnot(all.equal(got, w[names(got)], tolerance = 1e-6))
cat(length(got), "numbers agree with R\n")
