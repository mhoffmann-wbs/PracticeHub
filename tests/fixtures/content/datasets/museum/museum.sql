-- MySQL dump 10.13  Distrib 8.0.40, for macos14 (arm64)
-- A tiny made-up excerpt in the shape of the "atlas" museum database, for tests.
/*!40101 SET NAMES utf8 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;

DROP TABLE IF EXISTS `museums`;
CREATE TABLE `museums` (
  `museum_id` int NOT NULL,
  `name` varchar(50) DEFAULT NULL,
  `city` varchar(15) DEFAULT NULL,
  `country` varchar(15) DEFAULT NULL,
  PRIMARY KEY (`museum_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
LOCK TABLES `museums` WRITE;
/*!40000 ALTER TABLE `museums` DISABLE KEYS */;
INSERT INTO `museums` VALUES (1,'Musée d\'Orsay','Paris','France'),(2,'Rijksmuseum','Amsterdam','Netherlands'),(3,'Museum Folkwang','Essen','Germany');
/*!40000 ALTER TABLE `museums` ENABLE KEYS */;
UNLOCK TABLES;

DROP TABLE IF EXISTS `artists`;
CREATE TABLE `artists` (
  `artist_id` int NOT NULL,
  `full_name` varchar(30) DEFAULT NULL,
  `nationality` varchar(10) DEFAULT NULL,
  PRIMARY KEY (`artist_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
LOCK TABLES `artists` WRITE;
INSERT INTO `artists` VALUES (500,'Pierre-Auguste Renoir','French'),(511,'Piet Mondrian','Dutch'),(504,'August Macke','German'),(510,'Hans Memling','Dutch');
UNLOCK TABLES;

DROP TABLE IF EXISTS `works`;
CREATE TABLE `works` (
  `work_id` int NOT NULL,
  `name` varchar(120) DEFAULT NULL,
  `artist_id` int DEFAULT NULL,
  `style` varchar(20) DEFAULT NULL,
  `museum_id` int DEFAULT NULL,
  PRIMARY KEY (`work_id`),
  KEY `artist_id` (`artist_id`),
  KEY `museum_id` (`museum_id`),
  CONSTRAINT `works_ibfk_1` FOREIGN KEY (`artist_id`) REFERENCES `artists` (`artist_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
LOCK TABLES `works` WRITE;
INSERT INTO `works` VALUES (1,'Dance at Le moulin de la Galette',500,'Impressionist',1),(2,'Composition with Red, Blue and Yellow',511,'Modern Art',2),(3,'Lady with Parasol',504,'Expressionist',3),(4,'Portrait of a Man',510,'Baroque',2),(5,'Still Life with \"Fruit\"',510,'Baroque',NULL);
UNLOCK TABLES;

DROP TABLE IF EXISTS `product_prices`;
CREATE TABLE `product_prices` (
  `work_id` int DEFAULT NULL,
  `size_id` int DEFAULT NULL,
  `sale_price` int DEFAULT NULL,
  `regular_price` int DEFAULT NULL,
  KEY `work_id` (`work_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
LOCK TABLES `product_prices` WRITE;
INSERT INTO `product_prices` VALUES (1,20,400,500),(1,24,600,700),(2,20,300,350),(3,20,250,300),(4,24,200,250),(5,20,450,500);
UNLOCK TABLES;

/*!50001 DROP VIEW IF EXISTS `expensive`*/;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `expensive` AS select `product_prices`.`work_id` AS `work_id` from `product_prices` where (`product_prices`.`sale_price` > 400) */;
